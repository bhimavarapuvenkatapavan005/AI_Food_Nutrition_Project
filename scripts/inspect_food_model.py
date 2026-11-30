import sys
sys.path.insert(0, 'D:/23481A0527/AI_Food_Nutrition_Project')

import torch
from huggingface_hub import hf_hub_download
from pathlib import Path

print("Inspecting nateraw/food model...")

# Download config
try:
    config_file = hf_hub_download(repo_id="nateraw/food", filename="config.json")
    import json
    with open(config_file) as f:
        config = json.load(f)
    print("config.json keys:", list(config.keys()))
    print("model_type:", config.get("model_type"))
    print("architectures:", config.get("architectures"))
    print("id2label sample:", list(config.get("id2label", {}).items())[:5])
except Exception as e:
    print(f"config.json error: {e}")

# Inspect the state dict keys and shapes
try:
    model_file = hf_hub_download(repo_id="nateraw/food", filename="pytorch_model.bin")
    state = torch.load(model_file, map_location="cpu")
    print("\nState dict type:", type(state))
    if isinstance(state, dict):
        keys = list(state.keys())
        print(f"Total keys: {len(keys)}")
        print("First 5 keys:", keys[:5])
        print("Last 5 keys:", keys[-5:])
        # Find classifier layer
        for k in keys:
            if 'classifier' in k or 'head' in k or 'fc' in k:
                print(f"  Classifier key: {k} -> shape: {state[k].shape}")
except Exception as e:
    print(f"State dict error: {e}")
