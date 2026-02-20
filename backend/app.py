from flask import Flask, request, jsonify
from flask_cors import CORS
import subprocess
import tempfile
import os
import sys

app = Flask(__name__)
CORS(app)

def run_code(language, code, timeout=10):
    try:
        if language == "python":
            with tempfile.NamedTemporaryFile(suffix=".py", mode="w", delete=False, encoding="utf-8") as f:
                f.write(code)
                fname = f.name
            result = subprocess.run([sys.executable, fname], capture_output=True, text=True, timeout=timeout)
            os.unlink(fname)

        elif language == "javascript":
            with tempfile.NamedTemporaryFile(suffix=".js", mode="w", delete=False, encoding="utf-8") as f:
                f.write(code)
                fname = f.name
            result = subprocess.run(["node", fname], capture_output=True, text=True, timeout=timeout)
            os.unlink(fname)

        elif language == "bash":
            with tempfile.NamedTemporaryFile(suffix=".sh", mode="w", delete=False, encoding="utf-8") as f:
                f.write(code)
                fname = f.name
            result = subprocess.run(["bash", fname], capture_output=True, text=True, timeout=timeout)
            os.unlink(fname)

        else:
            return {"success": False, "error": f"Unsupported language: {language}"}

        return {
            "success": result.returncode == 0,
            "stdout": result.stdout,
            "stderr": result.stderr,
            "exit_code": result.returncode,
        }

    except subprocess.TimeoutExpired:
        return {"success": False, "error": "Timeout: Code 10 seconds se zyada chala"}
    except FileNotFoundError as e:
        return {"success": False, "error": f"Runtime not found: {e}"}
    except Exception as e:
        return {"success": False, "error": str(e)}


@app.route("/api/run", methods=["POST"])
def execute_code():
    data = request.json
    language = data.get("language", "python")
    code = data.get("code", "")
    if not code.strip():
        return jsonify({"success": False, "error": "Code empty hai"}), 400
    result = run_code(language, code)
    return jsonify(result)


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "version": "1.0.0"})


if __name__ == "__main__":
    print("🚀 DevFlow Backend starting on http://localhost:5000")
    app.run(debug=True, host="0.0.0.0", port=5000)