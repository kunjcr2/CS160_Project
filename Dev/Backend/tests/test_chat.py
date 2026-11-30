import json
from types import SimpleNamespace
from unittest.mock import Mock
import pytest
from fastapi import HTTPException
from app.controllers.conversation import chat as module


def setup(monkeypatch, operation, arguments):
    monkeypatch.setattr(module.settings, 'fake_ai', False)
    monkeypatch.setattr(module.settings, 'openai_api_key', 'test')
    client = Mock()
    call = SimpleNamespace(type='function_call', call_id='call1', name='care', arguments=json.dumps({'operation': operation, 'arguments': json.dumps(arguments)}))
    client.responses.create.side_effect = [SimpleNamespace(output=[call]), SimpleNamespace(output=[], output_text='Here are your records.')]
    monkeypatch.setattr(module, 'OpenAI', lambda **kwargs: client)
    return client


def test_reads_current_users_medications_and_preserves_history(monkeypatch):
    client = setup(monkeypatch, 'medications', {})
    read = Mock(return_value=[])
    monkeypatch.setattr(module.medications, 'list_medications', read)
    user = SimpleNamespace(id='user1', role='older_adult', timezone='America/Los_Angeles')
    body = module.ChatRequest(text='Which ones?', history=[module.Turn(role='user', content='Show my medicines')])
    result = module.chat(body, user, 'db', None, None, None)
    read.assert_called_once_with('user1', 'db')
    assert result['reply'] == 'Here are your records.'
    assert client.responses.create.call_args.kwargs['input'][0]['content'] == 'Show my medicines'


def test_proposal_uses_authenticated_identity_and_never_confirms(monkeypatch):
    setup(monkeypatch, 'propose', {'action_type': 'request_help', 'payload': {'older_adult_id': 'other', 'summary': 'Help', 'reason': 'user_request'}})
    propose = Mock(return_value=SimpleNamespace(summary_text='Confirm help?'))
    monkeypatch.setattr(module.actions, 'propose_action', propose)
    user = SimpleNamespace(id='user1', role='older_adult', timezone='UTC')
    result = module.chat(module.ChatRequest(text='Help please'), user, None, None, None, None)
    assert propose.call_args.args[0].payload['older_adult_id'] == 'user1'
    assert result['reply'] == 'Confirm help?'


def test_caregiver_cannot_use_self_service_chat():
    with pytest.raises(HTTPException) as error:
        module.chat(module.ChatRequest(text='Show medications'), SimpleNamespace(role='caregiver'), None, None, None, None)
    assert error.value.status_code == 403
