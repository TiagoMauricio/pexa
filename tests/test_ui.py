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


def test_dashboard_has_create_account_button(client: TestClient):
    """Dashboard offers a Create account action even when accounts already exist."""
    response = client.get("/ui/index.html")
    assert response.status_code == 200

    parser = DashboardParser()
    parser.feed(response.text)

    create_buttons = [button for button in parser.buttons if button.get("data-bs-target") == "#accountModal"]
    assert create_buttons, "dashboardContent must contain a button that opens the account modal"
    assert '<div class="modal fade" id="accountModal"' in response.text
