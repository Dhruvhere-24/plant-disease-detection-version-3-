"""
Black box function for botanical image generation.
Replace the body of this function with your actual image generation model.
"""

import os
import uuid
from PIL import Image, ImageDraw, ImageFont
from diffusers import StableDiffusionPipeline
import torch


device = torch.device("cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu")

TEMP_DIR = os.path.join(os.path.dirname(__file__), "temp")


def generate_img(prompt: str) -> str:
    """
    Generate a botanical image from a text prompt.

    Args:
        prompt: The user's text description (e.g. "a rare orchid").

    Returns:
        Absolute file path of the generated image saved in temp/.
    """
    os.makedirs(TEMP_DIR, exist_ok=True)
    filename = f"gen_{uuid.uuid4().hex[:12]}.png"
    # filename = "gen_14cfc77cc55c.png" # -- > img name is fixed for testing purposes <--
    filepath = os.path.join(TEMP_DIR, filename)

    model_id = "runwayml/stable-diffusion-v1-5"

    pipe = StableDiffusionPipeline.from_pretrained(
        model_id,
        torch_dtype=torch.float16
    ).to("cuda")

    model_path = "" ## paste here your model path for LoRA model
    pipe.unet.load_attn_procs(model_path)

    pipe.set_progress_bar_config(disable=False)

    prompt = prompt + ", detailed leaf, realistic, macro, detailed texture, 4k image"
    negative_prompt = "blurry, low quality, cartoon, fake, extreme lighting condition"


    generator = torch.Generator(device=device).manual_seed(42)

    # pipe.fuse_lora(lora_scale=0.7)  # 0.5–1.0 try karo

    steps = 50
    guide_sclae = 7.5
    with torch.no_grad():
        image = pipe(
            prompt=prompt,
            negative_prompt=negative_prompt,
            num_inference_steps= steps ,
            guidance_scale=guide_sclae ,
            generator=generator,
            height=256,
            width=256
        ).images[0]

    image.save(filepath, "PNG") ## I need this for Showing Generated image
    return filepath