from pathlib import Path

from credit_ml.config import DEFAULT_DATA_DIR, Settings
from credit_ml.synth import (
    APPROVAL_FILE,
    ROWS,
    SHOWCASE_FILE,
    generate_approval_rows,
    load_catalog,
    read_rows,
    write_datasets,
)


def test_generator_is_deterministic() -> None:
    assert generate_approval_rows(7) == generate_approval_rows(7)
    assert generate_approval_rows(7) != generate_approval_rows(8)


def test_datasets_are_small() -> None:
    for name in (APPROVAL_FILE, SHOWCASE_FILE):
        assert len(read_rows(DEFAULT_DATA_DIR / name)) == ROWS <= 50


def test_committed_csv_matches_generator(tmp_path: Path) -> None:
    """The CSV files in the repo must be reproducible with `credit-ml data`."""
    approval, showcase = write_datasets(tmp_path, Settings().random_seed)
    for fresh, name in ((approval, APPROVAL_FILE), (showcase, SHOWCASE_FILE)):
        assert fresh.read_text(encoding="utf-8") == (DEFAULT_DATA_DIR / name).read_text(
            encoding="utf-8"
        )


def test_catalog_mirrors_bank_products() -> None:
    catalog = load_catalog(DEFAULT_DATA_DIR)
    ids = {c.product_id for c in catalog}
    assert len(catalog) == 7
    assert {"credit_unsecured", "overdraft", "business_card"} <= ids
    assert all(c.min_amount_kopecks <= c.max_amount_kopecks for c in catalog)
