import sys
from pathlib import Path

import django
import pytest
from django.conf import settings

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[1] / "src")]

settings.configure(
    AUTH_USER_MODEL="accounts.User",
    DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
    DEFAULT_AUTO_FIELD="django.db.models.BigAutoField",
    INSTALLED_APPS=[
        "django.contrib.auth",
        "django.contrib.contenttypes",
        "quantityfield",
        "accounts",
        "entity",
    ],
)
django.setup()

from django.core.management import call_command  # noqa: E402
from django.db import connection  # noqa: E402
from entity.prediction_input import PredictionInput  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def database():
    call_command("migrate", run_syncdb=True, verbosity=0)
    # The model is not in a models.py, so migrate does not create its table
    with connection.schema_editor() as editor:
        editor.create_model(PredictionInput)
