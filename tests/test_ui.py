from html.parser import HTMLParser

from fastapi.testclient import TestClient


class DashboardParser(HTMLParser):
    """Collect buttons inside the dashboard content area."""

    def __init__(self):
        super().__init__()
        self.depth = 0
        self.dashboard_depth = None
        self.buttons = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if self.dashboard_depth is None and attributes.get("id") == "dashboardContent":
            self.dashboard_depth = self.depth
        if self.dashboard_depth is not None and tag == "button":
            self.buttons.append(attributes)
        if tag not in {"br", "hr", "img", "input", "link", "meta"}:
            self.depth += 1

    def handle_endtag(self, tag):
        if tag not in {"br", "hr", "img", "input", "link", "meta"}:
            self.depth -= 1
            if self.dashboard_depth is not None and self.depth == self.dashboard_depth:
                self.dashboard_depth = None


def test_accounts_page_has_create_account_button(client: TestClient):
    """The accounts page offers a Create account action in its header."""
    response = client.get("/ui/accounts.html")
    assert response.status_code == 200

    parser = DashboardParser()
    parser.feed(response.text)

    assert 'id="createAccountHeaderButton"' in response.text
    assert 'data-bs-target="#accountModal"' in response.text
    assert '<div class="modal fade" id="accountModal"' in response.text
