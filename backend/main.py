import requests
import os
import time
from dotenv import load_dotenv

# --- Configuration ---
# Load environment variables from .env file
load_dotenv()
# Use a more specific variable name to avoid conflicts
API_KEY = os.getenv("MESHY_API_KEY") 

# The correct API endpoint from the official documentation
BASE_API_URL = "https://api.meshy.ai/openapi/v2/text-to-3d"

# --- Main Functions ---

def poll_task_status(task_id, headers):
    """
    Polls the status of a given task ID until it succeeds or fails.
    
    Args:
        task_id (str): The ID of the task to poll.
        headers (dict): The authorization headers for the API request.

    Returns:
        dict: The full task object if successful, None otherwise.
    """
    polling_url = f"{BASE_API_URL}/{task_id}"
    while True:
        try:
            response = requests.get(polling_url, headers=headers, timeout=30)
            response.raise_for_status()
            
            task_data = response.json()
            status = task_data.get("status")

            if status == "SUCCEEDED":
                print(f"✅ Task {task_id} succeeded.")
                return task_data
            elif status == "FAILED":
                error_message = task_data.get("error", {}).get("message", "Unknown error")
                print(f"🔥 Task {task_id} failed: {error_message}")
                return None
            else:
                progress = task_data.get("progress", 0)
                print(f"⏳ Task {task_id} status: {status} | Progress: {progress}% | Retrying in 10 seconds...")
                time.sleep(10)

        except requests.exceptions.RequestException as err:
            print(f"🔥 An error occurred while polling task {task_id}: {err}")
            return None

def download_model(url, filename, headers):
    """
    Downloads a 3D model from a given URL and saves it.
    
    Args:
        url (str): The URL of the model file.
        filename (str): The local path to save the file.
        headers (dict): The authorization headers for the API request.
    """
    print(f"⬇️  Downloading model from {url}...")
    try:
        response = requests.get(url, headers=headers, timeout=300)
        response.raise_for_status()
        
        with open(filename, "wb") as f:
            f.write(response.content)
        print(f"🎉 Model saved successfully to '{filename}'!")

    except requests.exceptions.RequestException as err:
        print(f"🔥 Failed to download model: {err}")

def generate_3d_model_from_prompt(prompt, negative_prompt, output_filename_base):
    """
    Executes the full text-to-3D generation process: preview, refine, and download.
    
    Args:
        prompt (str): The user's text prompt.
        negative_prompt (str): Terms to exclude from the model.
        output_filename_base (str): The base name for the output files (e.g., "rocket").
    """
    if not API_KEY:
        print("🛑 ERROR: MESHY_API_KEY not found. Please create a .env file and add your key.")
        return

    headers = {
        "Authorization": f"Bearer {API_KEY}"
    }

    # === Step 1: Generate Preview Model ===
    print("\n--- Starting Preview Generation ---")
    preview_payload = {
        "mode": "preview",
        "prompt": prompt,
        "negative_prompt": negative_prompt,
        "art_style": "realistic", # You can make this a parameter later
    }
    
    try:
        response = requests.post(BASE_API_URL, headers=headers, json=preview_payload, timeout=30)
        print(f"🔍 Preview generation response: {response.status_code} | {response.text}")
        response.raise_for_status()
        print("✅ Preview generation request accepted.")
        preview_task_id = response.json()["result"]
        print(f"🎨 Preview task created with ID: {preview_task_id}")
    except requests.exceptions.RequestException as err:
        print(f"🔥 Failed to create preview task: {err}")
        return

    # === Step 2: Poll Preview Task and Download ===
    preview_task = poll_task_status(preview_task_id, headers)
    if not preview_task:
        return # Stop if preview failed
    
    # Download the preview model (optional, but good for seeing the intermediate step)
    preview_url = preview_task.get("model_urls", {}).get("glb")
    if preview_url:
        download_model(preview_url, f"{output_filename_base}_preview.glb", headers)
    else:
        print("⚠️ Could not find preview model URL.")


    # === Step 3: Refine the Preview Model ===
    print("\n--- Starting Refine Generation ---")
    refine_payload = {
        "mode": "refine",
        "preview_task_id": preview_task_id,
    }

    try:
        response = requests.post(BASE_API_URL, headers=headers, json=refine_payload, timeout=30)
        response.raise_for_status()
        refined_task_id = response.json()["result"]
        print(f"✨ Refine task created with ID: {refined_task_id}")
    except requests.exceptions.RequestException as err:
        print(f"🔥 Failed to create refine task: {err}")
        return

    # === Step 4: Poll Refine Task and Download ===
    refined_task = poll_task_status(refined_task_id, headers)
    if not refined_task:
        return # Stop if refine failed
    
    refined_url = refined_task.get("model_urls", {}).get("glb")
    if refined_url:
        download_model(refined_url, f"{output_filename_base}_refined.glb", headers)
    else:
        print("⚠️ Could not find refined model URL.")

# --- Run the Script ---
if __name__ == "__main__":
    # Define your generation parameters here
    USER_PROMPT = "a low-poly rocket ship, retro style"
    NEGATIVE_PROMPT = "blurry, low-quality, ugly, text, words"
    OUTPUT_FILENAME_BASE = "rocket"
    
    generate_3d_model_from_prompt(USER_PROMPT, NEGATIVE_PROMPT, OUTPUT_FILENAME_BASE)
