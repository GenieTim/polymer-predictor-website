import math

import pytest
from entity.prediction_input import PredictionInput
from quantityfield.units import ureg


@pytest.fixture
def prediction_input():
    return PredictionInput.objects.create(
        stoichiometric_imbalance=1.0,
        crosslink_conversion=0.95,
        crosslink_functionality=4,
        n_zerofunctional_chains=0,
        n_monofunctional_chains=20,
        n_bifunctional_chains=90,
        n_beads_zerofunctional=0,
        n_beads_monofunctional=10,
        n_beads_bifunctional=30,
        temperature=ureg.Quantity(293.15, "K"),
        density=ureg.Quantity(0.965, "g/cm^3"),
        bead_mass=ureg.Quantity(262.525, "g/mol"),
        mean_squared_bead_distance=ureg.Quantity(1.107, "nm^2"),
        plateau_modulus=ureg.Quantity(200, "kPa"),
        entanglement_sampling_cutoff=ureg.Quantity(2.5, "nm"),
    )


def test_quantities_are_stored_in_base_units(prediction_input):
    stored = PredictionInput.objects.get(pk=prediction_input.pk)
    assert stored.density.to("kg/cm^3").magnitude == pytest.approx(0.965e-3)
    assert stored.bead_mass.to("kg/mol").magnitude == pytest.approx(0.262525)
    assert stored.plateau_modulus.units == ureg.Unit("MPa")
    assert stored.plateau_modulus.magnitude == pytest.approx(0.2)


def test_quantities_can_be_filtered_in_other_units(prediction_input):
    matches = PredictionInput.objects.filter(pk=prediction_input.pk)
    assert matches.filter(plateau_modulus__gt=ureg.Quantity(100, "kPa")).exists()
    assert not matches.filter(plateau_modulus__gt=ureg.Quantity(300, "kPa")).exists()


def test_derived_values(prediction_input):
    stored = PredictionInput.objects.get(pk=prediction_input.pk)
    assert stored.get_b2() == pytest.approx(0.9)
    assert stored.get_n_chains_crosslinks() == 50
    assert stored.get_n_beads_total() == 30 * 90 + 10 * 20 + 50
    assert stored.get_mean_bead_distance().to("nm").magnitude == pytest.approx(
        math.sqrt(1.107 / (3 * math.pi / 8))
    )
    assert stored.get_bead_density().to("1/nm^3").magnitude == pytest.approx(
        0.965 / 262.525 * 6.022e23 / 1e21
    )
