from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """The user model src/forms.py expects: Django's user with an institution."""

    institution = models.CharField(max_length=255, blank=True)
