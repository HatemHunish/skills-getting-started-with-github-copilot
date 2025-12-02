from fastapi.testclient import TestClient
import pytest

from src.app import app, activities


@pytest.fixture(autouse=True)
def reset_activities():
    # backup and restore in-memory activities to avoid cross-test pollution
    orig = {k: {**v, 'participants': list(v.get('participants', []))} for k, v in activities.items()}
    yield
    activities.clear()
    activities.update({k: {**v, 'participants': list(orig[k].get('participants', []))} for k, v in orig.items()})


def test_get_activities():
    client = TestClient(app)
    res = client.get('/activities')
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data, dict)
    assert 'Chess Club' in data


def test_signup_and_unregister_flow():
    client = TestClient(app)
    activity = 'Chess Club'
    email = 'test.user@example.com'

    # Ensure not already present
    assert email not in activities[activity]['participants']

    # Sign up
    res = client.post(f"/activities/{activity}/signup", params={'email': email})
    assert res.status_code == 200
    assert 'Signed up' in res.json().get('message', '')
    assert email in activities[activity]['participants']

    # Sign up again should fail
    res = client.post(f"/activities/{activity}/signup", params={'email': email})
    assert res.status_code == 400

    # Unregister
    res = client.delete(f"/activities/{activity}/unregister", params={'email': email})
    assert res.status_code == 200
    assert 'Unregistered' in res.json().get('message', '')
    assert email not in activities[activity]['participants']

    # Unregister again should fail
    res = client.delete(f"/activities/{activity}/unregister", params={'email': email})
    assert res.status_code == 400
