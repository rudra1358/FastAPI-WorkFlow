from app.preprocessing import clean_text


def test_lowercases_and_collapses_whitespace():
    assert clean_text("  GREAT   Product \n") == "great product"


def test_expands_negations_and_curly_apostrophes():
    assert clean_text("I didn’t like it") == "i did not like it"


def test_replaces_urls_and_drops_emoji():
    assert clean_text("See https://example.com/x 😀 now!") == "see url now!"
