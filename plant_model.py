"""
Black box function for plant disease prediction.
Replace the body of this function with your actual ML model inference.
"""
import argparse as ap
import tensorflow as tf
import warnings
from Language_model import generate_text_v2 as gt2
warnings.filterwarnings("ignore", category=FutureWarning)

name_list = ['Apple_scab',
 'Apple Black_rot',
 'Apple Cedar / apple rust',
 'Apple healthy',
 'Background without leaves',
 'Blueberry healthy',
 'Cherry Powdery_mildew',
 'Cherry healthy',
 'Corn Cercospora leaf/ spot Gray leaf spot',
 'Corn Common_rust',
 'Corn Northern_Leaf_Blight',
 'Corn healthy',
 'Grape Black_rot',
 'Grape Esca_(Black_Measles)',
 'Grape Leaf_blight_(Isariopsis_Leaf_Spot)',
 'Grape healthy',
 'Orange Haunglongbing_(Citrus_greening)',
 'Peach Bacterial_spot',
 'Peach healthy',
 'Pepper, bell Bacterial_spot',
 'Pepper, bell healthy',
 'Potato Early_blight',
 'Potato Late_blight',
 'Potato healthy',
 'Raspberry healthy',
 'Soybean healthy',
 'Squash Powdery_mildew',
 'Strawberry Leaf_scorch',
 'Strawberry healthy',
 'Tomato Bacterial_spot',
 'Tomato Early_blight',
 'Tomato Late_blight',
 'Tomato Leaf_Mold',
 'Tomato Septoria_leaf_spot',
 'Tomato Spider_mites Two-spotted_spider_mite',
 'Tomato Target_Spot',
 'Tomato Tomato_Yellow_Leaf_Curl_Virus',
 'Tomato Tomato_mosaic_virus',
 'Tomato healthy']
## List to store names of the classes for prediction

parser = ap.ArgumentParser()
parser.add_argument("--model-path", default="Model_area/DenseNet.keras")
args = parser.parse_args()

model = tf.keras.models.load_model(args.model_path)
# model.summary()


def disease_pred(img_path: str) -> str:
    """
    Predict plant disease from an image file.

    Args:
        img_path: Absolute path to the uploaded plant image (saved in temp/).

    Returns:
        Prediction string (e.g. "healthy plant", "leaf blight", etc.)
    """
    img = tf.keras.utils.load_img(img_path, target_size=(160, 160))
        
    img_array = tf.keras.utils.img_to_array(img)
    img_array = tf.expand_dims(img_array, 0) 

    pred = model.predict(img_array)
    pred_class = tf.argmax(pred, axis=1).numpy()[0]

    llm_prompt = name_list[pred_class] + " found in image. Please suggest me the best product for protecting my plants from this disease."
    return gt2(llm_prompt)

if __name__ == "__main__":

    img_path = "test/test.jpg"
    img = tf.keras.utils.load_img(img_path, target_size=(160, 160))
        
    img_array = tf.keras.utils.img_to_array(img)
    img_array = tf.expand_dims(img_array, 0) 
    
    print(f"📐 Preprocessed Image Shape: {img_array.shape}")

    pred = model.predict(img_array)

    # 1. Sabse badi probability (confidence) nikalne ke liye
    confidence_tensor = tf.reduce_max(pred, axis=1)
    confidence = confidence_tensor.numpy()[0]

    # 2. SATH ME: Class index bhi nikal lo
    pred_class = tf.argmax(pred, axis=1).numpy()[0]

    print(f"🧠 Predicted Class: {name_list[pred_class]}")
    print(f"🔥 Confidence Score: {confidence * 100:.2f}%")

