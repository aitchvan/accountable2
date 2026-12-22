"""The test account. Imported only while ACCOUNTABLE_TEST_AUTH is on, which the app refuses with a live database.

The end-to-end tests and ui-check sign in as this person, so no real password is used and Supabase is never called.
"""

from backend.errors import NotSignedIn
from backend.services.users import Person

TEST_TOKEN = "accountable-test-session"
TEST_PERSON = Person(id="test-person", email="test.person@example.com", display_name="Test Person")


def verify(token: str) -> Person:
    if token != TEST_TOKEN:
        raise NotSignedIn()
    return TEST_PERSON
