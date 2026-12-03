"""Offline tests for the demo app. No Azure, no gateway, no network."""

from __future__ import annotations

import json
import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

import app as meetings_app


class FakeGatewayResponse:
    status_code = 200
    headers: dict[str, str] = {}
    text = ""

    def json(self) -> dict:
        return {
            "choices": [
                {
                    "message": {
                        "content": json.dumps(
                            {
                                "summary": "The team agreed to revert the ORM change.",
                                "decisions": [{"text": "Revert the ORM change", "rationale": "It broke the API"}],
                                "action_items": [{"task": "Write the postmortem", "owner": "Elena Prat", "due": None}],
                            }
                        )
                    }
                }
            ]
        }


class MeetingsApiTest(unittest.TestCase):
    def setUp(self) -> None:
        self.client = TestClient(meetings_app.app)

    def test_meeting_returns_the_transcript(self) -> None:
        response = self.client.get("/meetings/c01")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["id"], "c01")
        self.assertIn("transcript", response.json())

    def test_unknown_meeting_is_404(self) -> None:
        self.assertEqual(self.client.get("/meetings/nope").status_code, 404)

    def test_decisions_without_ai_is_501(self) -> None:
        with patch.dict(os.environ, {"AI_GATEWAY_URL": "", "AI_GATEWAY_KEY": ""}):
            response = self.client.post("/decisions/c01")
        self.assertEqual(response.status_code, 501)
        self.assertIn("AI not configured", response.json()["detail"])

    def test_decisions_with_gateway_is_200(self) -> None:
        with patch.dict(
            os.environ,
            {
                "AI_GATEWAY_URL": "https://gw.example",
                "AI_GATEWAY_KEY": "secret",
                "AI_GATEWAY_MODEL": "chat",
            },
        ):
            with patch("app.httpx.post", return_value=FakeGatewayResponse()) as post:
                response = self.client.post("/decisions/c01")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["summary"], "The team agreed to revert the ORM change.")
        args, kwargs = post.call_args
        self.assertEqual(args[0], "https://gw.example/openai/v1/chat/completions")
        self.assertEqual(kwargs["headers"]["Authorization"], "Bearer secret")

    def test_alias_url_is_not_rewritten(self) -> None:
        with patch.dict(os.environ, {"AI_GATEWAY_URL": "https://gw.example/openai/v1/chat/completions"}):
            self.assertEqual(
                meetings_app._gateway_url(),
                "https://gw.example/openai/v1/chat/completions",
            )


if __name__ == "__main__":
    unittest.main()
