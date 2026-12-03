from fastapiproject.geo import (
    cell_center,
    coarse_cell,
    grid_neighbors,
    jitter,
    make_geo,
    normalize_area,
)


def test_no_exact_location_stored():
    lat = 51.50740012
    lon = -0.1277583

    geo = make_geo(lat, lon, precision="1km", label="London", hidden=False)

    assert geo["lat"] != lat
    assert geo["lon"] != lon
    assert "address" not in geo
    # Stored coordinates are cell-centered, not the exact user location.
    assert geo["lat"] == cell_center(geo["cell"])[0]
    assert geo["lon"] == cell_center(geo["cell"])[1]


def test_coarse_cell_hides_precise_location():
    cell = coarse_cell(51.5074, -0.1278, precision="5km")

    assert isinstance(cell, str)
    assert len(cell) > 0
    # Different precise points in the same coarse area map to the same cell.
    assert coarse_cell(51.5074, -0.1278, precision="5km") == cell
    assert coarse_cell(51.50745, -0.12775, precision="5km") == cell


def test_hidden_geo_is_not_returned_in_public_cell():
    geo = make_geo(51.5074, -0.1278, precision="hidden", label="London", hidden=True)

    assert geo["hidden"] is True
    assert geo["cell"] == ""
    assert geo["lat"] is None
    assert geo["lon"] is None


def test_grid_neighbors_are_coarse_cells():
    cell = coarse_cell(51.5074, -0.1278, precision="5km")
    neighbors = grid_neighbors(cell)

    assert cell in neighbors
    assert len(neighbors) == 9


def test_jitter_is_deterministic_and_not_exact():
    a = jitter("user-1", "51.5:-0.1")
    b = jitter("user-1", "51.5:-0.1")

    assert a == b
    assert a != (0.0, 0.0)


def test_area_normalization():
    area = normalize_area(label="  London ", city="London", region="England", country="UK")

    assert area["label"] == "London"
    assert area["city"] == "London"
    assert area["region"] == "England"
    assert area["country"] == "UK"
