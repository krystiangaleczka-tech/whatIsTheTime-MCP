import json
import sys
from src.timezone_mcp.server import StdioRPC

# Test initialization
test_msg = {
    "jsonrpc": "2.0",
    "id": 1,
    "method": "initialize"
}

print("Testing timezone MCP...")
print("Input:", json.dumps(test_msg))

# Simulate the message processing
rpc = StdioRPC()
try:
    rpc._handle_request(test_msg)
    print("✓ Initialization test passed")
except Exception as e:
    print("✗ Error:", e)

# Test tools/call
test_tool_msg = {
    "jsonrpc": "2.0",
    "id": 2,
    "method": "tools/call",
    "params": {
        "name": "time",
        "arguments": {}
    }
}

print("\nTesting time tool...")
print("Input:", json.dumps(test_tool_msg))
try:
    rpc._handle_request(test_tool_msg)
    print("✓ Time tool test passed")
except Exception as e:
    print("✗ Error:", e)
