## Refrence file present in "\Faltu kam\Rail_mangment using AI"
from huggingface_hub import InferenceClient

## API area

chat_history = [
    {
        "role": "system",
        "content": "You are PlantCare AI, an agricultural assistant. and answer every question in 50 words or less. most important Finish sentence properly if bigger sentence than 50 words."
    }
]

def generate_text_v2(prompt):
    chat_history.append({"role": "user", "content": prompt})

    response = client.chat.completions.create(
        model="meta-llama/Llama-3.1-8B-Instruct",
        messages=chat_history[-5:],
        max_tokens=100
    )

    reply = response.choices[0].message["content"]

    chat_history.append({"role": "assistant", "content": reply})

    ## Testing reply 
#     reply = '''
# # 🌱 Plant Care AI

# > Hello! I am your personal digital botanist. 🍃

# I can assist you with various aspects of gardening, plant maintenance, and plant health:

# * 🩺 **Disease Diagnosis**: Identify spots, wilts, and pests affecting your crops or house plants.
# * 💧 **Care Routines**: Get tailored watering schedules, sunlight requirements, and soil mixtures.
# * 🌿 **General Topics**: Discover propagation tricks, fertilizer schedules, and general green thumb wisdom.

# ### ⚠️ Current Status 
#     '''

    return reply


if __name__ == "__main__" :
    print(generate_text_v2("Hello, who are you?"));print()
    print(generate_text_v2("Tomato___Early_blight found in image"));print()
    print(generate_text_v2("Can you tell me about which product, I should use for protecting my plants?"));print()