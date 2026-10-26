"""Check terminal editing and recovery from malformed input."""

import sys
from types import SimpleNamespace

import pytest

from assistance import cli
from assistance.config import Settings


async def test_cli_continues_after_invalid_input(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    messages: list[str] = []
    closed = False
    inputs = iter(
        [
            UnicodeDecodeError("utf-8", b"\xd0", 0, 1, "incomplete character"),
            "Нужен овердрафт на 2 миллиона, не срочно.",
            "/exit",
        ]
    )

    def read_input(prompt: str) -> str:
        value = next(inputs)
        if isinstance(value, UnicodeDecodeError):
            raise value
        return value

    class FakeAssistant:
        def __init__(self, settings: Settings) -> None:
            pass

        async def reply(self, user_id: str, message: str, session_id: str) -> SimpleNamespace:
            messages.append(message)
            return SimpleNamespace(reply="Уточните срок финансирования.")

        async def close(self) -> None:
            nonlocal closed
            closed = True

    monkeypatch.setattr("builtins.input", read_input)
    monkeypatch.setattr(cli, "Assistant", FakeAssistant)
    await cli.dialogue("demo", Settings(_env_file=None))

    assert messages == ["Нужен овердрафт на 2 миллиона, не срочно."]
    assert "Ошибка кодировки ввода" in capsys.readouterr().out
    assert closed


@pytest.mark.skipif(sys.platform != "linux", reason="Uses a Linux pseudo-terminal")
@pytest.mark.parametrize("mistyped", ["л", "🙂"])
def test_terminal_backspace_preserves_utf8(monkeypatch: pytest.MonkeyPatch, mistyped: str) -> None:
    import os
    import pty
    import termios

    master, slave = pty.openpty()
    try:
        original = termios.tcgetattr(slave)
        original[0] &= ~cli.LINUX_IUTF8
        termios.tcsetattr(slave, termios.TCSANOW, original)
        expected = "Нужен овердрафт на 2 миллиона, не срочно."
        with os.fdopen(slave, encoding="utf-8", errors="strict", closefd=False) as stream:
            monkeypatch.setattr(sys, "stdin", stream)
            with cli.utf8_terminal():
                entered = expected + mistyped
                os.write(master, entered.encode("utf-8") + b"\x7f\n")
                assert stream.readline() == expected + "\n"
            assert termios.tcgetattr(slave) == original
    finally:
        os.close(master)
        os.close(slave)
