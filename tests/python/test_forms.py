from django.contrib.auth import authenticate

import forms


def test_registration_form_creates_a_user_that_can_log_in():
    form = forms.CustomUserCreationForm(
        {
            "email": "ada@example.org",
            "username": "ada",
            "first_name": "Ada",
            "last_name": "Lovelace",
            "institution": "Example",
            "password1": "correct-horse-battery",
            "password2": "correct-horse-battery",
        }
    )
    assert form.is_valid(), form.errors
    user = form.save()
    assert (user.email, user.institution) == ("ada@example.org", "Example")
    assert authenticate(username="ada", password="correct-horse-battery") == user


def test_prediction_form_accepts_its_defaults_and_checks_bounds():
    initial = {
        name: field.initial
        for name, field in forms.PolymerPredictionForm().fields.items()
    }
    form = forms.PolymerPredictionForm(initial)
    assert form.is_valid(), form.errors
    assert form.cleaned_data["crosslink_functionality"] == 4

    form = forms.PolymerPredictionForm({**initial, "crosslink_conversion": 1.5})
    assert list(form.errors) == ["crosslink_conversion"]


def test_prediction_form_renders_markup_in_labels():
    html = forms.PolymerPredictionForm().as_p()
    assert "<i>T</i> [K] (Temperature)" in html
    assert "M<sub>w</sub>" in html
