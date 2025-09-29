import sys
from .server import run_stdio_server


def main() -> None:
    # Entrypoint for stdio execution
    try:
        run_stdio_server()
    except KeyboardInterrupt:
        pass
    except Exception as e:
        # Write to stderr to avoid corrupting JSON-RPC on stdout
        print(f"timezone-mcp server error: {e}", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()

