import argparse
import asyncio
import logging
import sys
from collections.abc import Iterator
from contextlib import contextmanager
from uuid import uuid4

from assistance.agent import Assistant, AssistantError
from assistance.config import Settings
from assistance.mock_services import list_clients

LINUX_IUTF8 = 0x4000


@contextmanager
def utf8_terminal() -> Iterator[None]:
    """
    Let a Linux terminal erase whole UTF-8 characters, then restore its settings.

    Other platforms, and a stdin that is not a terminal, are left unchanged.
    Python 3.12 does not expose the Linux `IUTF8` flag through `termios`.

    Returns:
        `Iterator[None]`: Context manager around the terminal mode change
    """
    if sys.platform != "linux" or not sys.stdin.isatty():
        yield
        return

    import termios

    descriptor = sys.stdin.fileno()
    previous = termios.tcgetattr(descriptor)
    current = previous.copy()
    # Python 3.12 does not expose Linux's IUTF8 flag through termios.
    current[0] |= LINUX_IUTF8
    termios.tcsetattr(descriptor, termios.TCSANOW, current)
    try:
        yield
    finally:
        termios.tcsetattr(descriptor, termios.TCSANOW, previous)


async def dialogue(user_id: str, settings: Settings) -> None:
    """
    Run a local conversation for one demo client.

    `/reset` starts a new dialogue. `/exit` and end of input leave the program.
    The assistant connection is closed when the loop ends.
    """
    assistant = Assistant(settings)
    session_id = str(uuid4())
    print("Кредитный ассистент. Банк и ML: mock. /reset — новый диалог, /exit — выход.")
    try:
        while True:
            try:
                # No request is active while this standalone CLI waits for input.
                message = input("\nВы: ").strip()  # noqa: ASYNC250
            except EOFError:
                break
            except UnicodeDecodeError:
                print("Ошибка кодировки ввода. Повторите сообщение в UTF-8.")
                continue
            if message == "/exit":
                break
            if message == "/reset":
                assistant.reset(session_id, user_id)
                session_id = str(uuid4())
                print("Диалог очищен.")
                continue
            if not message:
                continue
            try:
                result = await assistant.reply(user_id, message, session_id)
            except (AssistantError, ValueError, PermissionError) as error:
                print(f"Ошибка: {error}")
                continue
            print(f"\nАссистент: {result.reply}")
    finally:
        await assistant.close()


def main() -> None:
    """
    Start the terminal client for one demo alias or user id.

    `--list-clients` prints the fixtures and does not open a dialogue.
    """
    parser = argparse.ArgumentParser(description="Local Qwen credit assistant with MCP tools")
    parser.add_argument("--client", default="mayak", help="Demo alias or user UUID")
    parser.add_argument("--list-clients", action="store_true")
    parser.add_argument("--verbose", action="store_true", help="Log tool names and result statuses")
    arguments = parser.parse_args()
    clients = list_clients()
    if arguments.list_clients:
        for client in clients:
            print(f"{client['alias']:8} {client['user_id']} {client['name']}")
        return
    user_id = next(
        (
            client["user_id"]
            for client in clients
            if arguments.client in {client["alias"], client["user_id"]}
        ),
        None,
    )
    if user_id is None:
        parser.error("Неизвестный демоклиент. Используйте --list-clients.")
    logging.basicConfig(
        level=logging.INFO if arguments.verbose else logging.WARNING,
        format="%(levelname)s %(name)s: %(message)s",
    )
    logging.getLogger("httpx").setLevel(logging.WARNING)
    try:
        with utf8_terminal():
            asyncio.run(dialogue(user_id, Settings()))
    except KeyboardInterrupt:
        print("\nДиалог завершён.")


if __name__ == "__main__":
    main()
