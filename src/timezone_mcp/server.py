import json
import sys
import threading
import time
from datetime import datetime
from typing import Any, Dict, Optional

import pytz
from tzlocal import get_localzone


# Minimal JSON-RPC 2.0 over stdio for MCP-like tool exposure


class StdioRPC:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._next_id = 1

    def _read_message(self) -> Optional[Dict[str, Any]]:
        headers: Dict[str, str] = {}
        while True:
            line = sys.stdin.buffer.readline()
            if not line:
                return None
            line = line.strip()
            if not line:
                break
            try:
                key, val = line.decode("utf-8").split(":", 1)
            except ValueError:
                continue
            headers[key.strip().lower()] = val.strip()

        if not headers:
            return None

        length = int(headers.get("content-length", "0"))
        if length <= 0:
            return None

        body = sys.stdin.buffer.read(length)
        if not body:
            return None
        return json.loads(body.decode("utf-8"))

    def _write_message(self, payload: Dict[str, Any]) -> None:
        data = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        sys.stdout.buffer.write(f"Content-Length: {len(data)}\r\n\r\n".encode("ascii"))
        sys.stdout.buffer.write(data)
        sys.stdout.buffer.flush()

    def serve(self) -> None:
        while True:
            msg = self._read_message()
            if msg is None:
                # stdin closed
                break
            try:
                if "method" in msg:
                    self._handle_request(msg)
                else:
                    # notifications not used here
                    pass
            except Exception as e:
                if "id" in msg:
                    self._write_message(
                        {
                            "jsonrpc": "2.0",
                            "id": msg["id"],
                            "error": {"code": -32603, "message": str(e)},
                        }
                    )

    def _handle_request(self, req: Dict[str, Any]) -> None:
        method = req.get("method")
        req_id = req.get("id")
        params = req.get("params", {}) or {}

        if method == "initialize":
            result = {
                "protocolVersion": "2024-11-05",  # nominal protocol string
                "capabilities": {
                    "tools": {
                        "time": {
                            "name": "time",
                            "description": "Get current time for local or specified IANA timezone",
                            "inputSchema": {
                                "type": "object",
                                "properties": {
                                    "timezone": {
                                        "type": "string",
                                        "description": "IANA timezone, e.g., Europe/Warsaw. Optional for local.",
                                    }
                                },
                            },
                        },
                        "list_timezones": {
                            "name": "list_timezones",
                            "description": "List available IANA timezones (optionally filtered by prefix)",
                            "inputSchema": {
                                "type": "object",
                                "properties": {
                                    "prefix": {
                                        "type": "string",
                                        "description": "Optional case-insensitive prefix to filter zones",
                                    }
                                },
                            },
                        }
                    }
                },
            }
            self._write_message({"jsonrpc": "2.0", "id": req_id, "result": result})
            return

        if method == "tools/call":
            name = params.get("name")
            args = params.get("arguments", {}) or {}
            if name == "time":
                tz_arg = args.get("timezone")
                result = self._tool_get_time(tz_arg)
                self._write_message({"jsonrpc": "2.0", "id": req_id, "result": result})
                return
            if name == "list_timezones":
                prefix = args.get("prefix")
                result = self._tool_list_timezones(prefix)
                self._write_message({"jsonrpc": "2.0", "id": req_id, "result": result})
                return
            self._write_message(
                {
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "error": {"code": -32601, "message": f"Unknown tool: {name}"},
                }
            )
            return

        if method == "ping":
            self._write_message({"jsonrpc": "2.0", "id": req_id, "result": {"ok": True}})
            return

        # Default: method not found
        self._write_message(
            {
                "jsonrpc": "2.0",
                "id": req_id,
                "error": {"code": -32601, "message": f"Method not found: {method}"},
            }
        )

    def _tool_get_time(self, timezone: Optional[str]) -> Dict[str, Any]:
        if timezone:
            try:
                tz = pytz.timezone(timezone)
            except Exception:
                return {
                    "content": [
                        {
                            "type": "text",
                            "text": json.dumps(
                                {
                                    "error": "Invalid timezone",
                                    "hint": "Use an IANA timezone like Europe/Warsaw",
                                }
                            ),
                        }
                    ]
                }
        else:
            tz = get_localzone()

        now = datetime.now(tz)
        iso = now.isoformat()
        result = {
            "content": [
                {
                    "type": "text",
                    "text": json.dumps(
                        {
                            "timezone": str(tz),
                            "epoch": int(now.timestamp()),
                            "iso": iso,
                            "date": now.strftime("%Y-%m-%d"),
                            "time": now.strftime("%H:%M:%S"),
                            "utc_offset": now.strftime("%z"),
                        }
                    ),
                }
            ]
        }
        return result

    def _tool_list_timezones(self, prefix: Optional[str]) -> Dict[str, Any]:
        zones = sorted(pytz.all_timezones)
        if prefix:
            p = prefix.lower()
            zones = [z for z in zones if z.lower().startswith(p)]
        # Return as newline-delimited for readability, wrapped in a single text block
        return {
            "content": [
                {
                    "type": "text",
                    "text": json.dumps({"count": len(zones), "timezones": zones}),
                }
            ]
        }


def run_stdio_server() -> None:
    # Some MCP hosts expect an initial blocking read/write loop
    rpc = StdioRPC()
    rpc.serve()
