#uvicorn api:app --reload 

import os
import requests
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from dotenv import load_dotenv
import httpx


# --- Configuration & Setup ---

load_dotenv()
API_KEY = os.getenv("MESHY_API_KEY")
print(f"Using API Key: {API_KEY}...")  # Print only the first 8 characters for security
BASE_API_URL = "https://api.meshy.ai/openapi/v2/text-to-3d"

app = FastAPI(
    title="NirmanAI API",
    description="The backend service for NirmanAI, handling 3D model generation.",
    version="0.1.0",
)

# --- CORS Middleware ---
# Read comma-separated origins from env CORS_ORIGINS or allow all by default
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "*")
if CORS_ORIGINS == "*":
    origins = ["*"]
else:
    origins = [o.strip() for o in CORS_ORIGINS.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# A simple in-memory dictionary to act as our "database" for tracking job states.
# In a production app, you would use a real database like PostgreSQL or Redis.
job_store = {}

# --- Pydantic Models ---

class PromptRequest(BaseModel):
    prompt: str
    negative_prompt: str = "low quality, blurry, ugly, text"

# --- API Endpoints ---

@app.get("/")
async def root():
    return {"message": "Welcome to the NirmanAI Backend! The workshop is open."}

@app.post("/api/v1/generate")
async def start_generation(request: PromptRequest):
    if not API_KEY:
        raise HTTPException(status_code=500, detail="MESHY_API_KEY not configured.")

    headers = {"Authorization": f"Bearer {API_KEY}"}
    payload = {
        "mode": "preview",
        "prompt": request.prompt,
        "negative_prompt": request.negative_prompt,
    }

    try:
        response = requests.post(BASE_API_URL, headers=headers, json=payload, timeout=30)
        response.raise_for_status()
        task_id = response.json()["result"]
        
        # Store the initial job state in our in-memory store
        job_store[task_id] = {
            "status": "PREVIEW_IN_PROGRESS",
            "refined_task_id": None
        }
        
        print(f"🎨 Preview task created: {task_id}")
        return {"task_id": task_id}

    except requests.exceptions.RequestException as err:
        print(f"🔥 Error starting generation: {err}")
        raise HTTPException(status_code=503, detail="Error connecting to Meshy API.")

@app.get("/api/v1/status/{task_id}")
async def get_status(task_id: str):
    if task_id not in job_store:
        raise HTTPException(status_code=404, detail="Job ID not found.")

    headers = {"Authorization": f"Bearer {API_KEY}"}
    job = job_store[task_id]
    current_status = job["status"]

    try:
        # === Check Preview Status ===
        if current_status == "PREVIEW_IN_PROGRESS":
            preview_url = f"{BASE_API_URL}/{task_id}"
            response = requests.get(preview_url, headers=headers, timeout=30)
            response.raise_for_status()
            data = response.json()

            if data["status"] == "SUCCEEDED":
                # Preview is done! Now, automatically start the refine step.
                print(f"✅ Preview {task_id} succeeded. Starting refine step.")
                refine_payload = {"mode": "refine", "preview_task_id": task_id}
                refine_response = requests.post(BASE_API_URL, headers=headers, json=refine_payload, timeout=30)
                refine_response.raise_for_status()
                
                refined_task_id = refine_response.json()["result"]
                job["status"] = "REFINE_IN_PROGRESS"
                job["refined_task_id"] = refined_task_id
                print(f"✨ Refine task created: {refined_task_id}")
                
                return {"status": "REFINING", "progress": 0}

            elif data["status"] == "FAILED":
                job["status"] = "FAILED"
                return {"status": "FAILED", "error": data.get("error", {}).get("message")}
            
            else: # Still in progress
                return {"status": "PREVIEWING", "progress": data.get("progress", 0)}

        # === Check Refine Status ===
        elif current_status == "REFINE_IN_PROGRESS":
            refined_task_id = job["refined_task_id"]
            refine_url = f"{BASE_API_URL}/{refined_task_id}"
            response = requests.get(refine_url, headers=headers, timeout=30)
            response.raise_for_status()
            data = response.json()

            if data["status"] == "SUCCEEDED":
                job["status"] = "COMPLETED"
                model_url = data.get("model_urls", {}).get("glb")
                return {"status": "SUCCEEDED", "model_url": model_url}
            
            elif data["status"] == "FAILED":
                job["status"] = "FAILED"
                return {"status": "FAILED", "error": data.get("error", {}).get("message")}

            else: # Still refining
                return {"status": "REFINING", "progress": data.get("progress", 0)}
        
        # === Final States ===
        else:
            return {"status": job["status"]}

    except requests.exceptions.RequestException as err:
        print(f"🔥 Error during status check: {err}")
        raise HTTPException(status_code=503, detail="Error connecting to Meshy API during status check.")

@app.get("/api/v1/proxy-model")
async def proxy_model(url: str):
    """
    Proxy endpoint to serve 3D model files from Meshy.ai with proper CORS headers.
    This solves the CORS issue when loading GLB files in the frontend.
    """
    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url)
            response.raise_for_status()
            
            # Get the content type from the original response
            content_type = response.headers.get("content-type", "application/octet-stream")
            
            # Create a streaming response with proper headers
            def generate():
                yield response.content
            
            return StreamingResponse(
                generate(),
                media_type=content_type,
                headers={
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "GET, OPTIONS",
                    "Access-Control-Allow-Headers": "*",
                    "Content-Disposition": "inline; filename=model.glb"
                }
            )
    except httpx.RequestError as err:
        print(f"🔥 Error proxying model: {err}")
        raise HTTPException(status_code=503, detail="Error fetching 3D model file.")
    except Exception as err:
        print(f"🔥 Unexpected error: {err}")
        raise HTTPException(status_code=500, detail="Internal server error.")
