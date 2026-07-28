import os
import uuid
from flask import Flask, render_template, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from plant_model import disease_pred
from img_gen import generate_img
from Language_model import generate_text_v2

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 16 * 1024 * 1024

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMP_DIR = os.path.join(BASE_DIR, "temp")
ALLOWED_EXT = {"png", "jpg", "jpeg", "webp", "gif"}
os.makedirs(TEMP_DIR, exist_ok=True)


def _save_upload(file) -> str:
    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else "png"
    name = f"up_{uuid.uuid4().hex[:12]}.{ext}"
    path = os.path.join(TEMP_DIR, name)
    file.save(path)
    return path


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/temp/<path:filename>")
def serve_temp(filename):
    return send_from_directory(TEMP_DIR, filename)


@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json(force=True)
    message = data.get("message", "")
    mode = data.get("mode", "text")

    if not message.strip():
        return jsonify({"error": "empty message"}), 400

    reply =generate_text_v2(message)

    return jsonify({"response": reply, "mode": mode})


@app.route("/api/diagnose", methods=["POST"])
def diagnose():
    if "image" not in request.files:
        return jsonify({"error": "no image"}), 400

    file = request.files["image"]
    if not file.filename:
        return jsonify({"error": "empty file"}), 400

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXT:
        return jsonify({"error": f"unsupported type: {ext}"}), 400

    saved_path = _save_upload(file)

    pred = disease_pred(saved_path)

    return jsonify({
        "prediction": pred,
        "image_url": f"/temp/{os.path.basename(saved_path)}"
    })


@app.route("/api/generate", methods=["POST"])
def generate():
    data = request.get_json(force=True)
    prompt = data.get("prompt", "")

    if not prompt.strip():
        return jsonify({"error": "empty prompt"}), 400

    gen_path = generate_img(prompt)

    return jsonify({
        "image_url": f"/temp/{os.path.basename(gen_path)}"
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8900, debug=True)