#!/usr/bin/env python3
"""
Test script to verify Ollama connection and model performance
"""

import requests
import time
import json

def test_ollama_api():
    """Test Ollama API connection"""
    try:
        # Test if service is running
        response = requests.get("http://localhost:11434/api/tags", timeout=5)
        if response.status_code == 200:
            print("✅ Ollama API is responding")
            
            models = response.json().get("models", [])
            if models:
                print(f"📦 Found {len(models)} models:")
                for model in models:
                    print(f"  - {model['name']}")
                return models
            else:
                print("⚠️  No models installed")
                return []
        else:
            print(f"❌ API returned status {response.status_code}")
            return None
            
    except Exception as e:
        print(f"❌ Cannot connect to Ollama API: {e}")
        return None

def test_model_performance(model_name="mistral"):
    """Test model response time and quality"""
    print(f"\n🧪 Testing {model_name} performance...")
    
    test_prompt = "Explain what a GPU is in one sentence."
    
    try:
        start_time = time.time()
        
        response = requests.post(
            "http://localhost:11434/api/chat",
            json={
                "model": model_name,
                "messages": [{"role": "user", "content": test_prompt}],
                "stream": False
            },
            timeout=60
        )
        
        end_time = time.time()
        response_time = end_time - start_time
        
        if response.status_code == 200:
            result = response.json()
            ai_response = result["message"]["content"]
            
            print(f"✅ Response time: {response_time:.2f} seconds")
            print(f"📝 Response: {ai_response}")
            
            # Performance assessment
            if response_time < 10:
                print("🚀 Excellent performance!")
            elif response_time < 30:
                print("👍 Good performance")
            else:
                print("⏳ Slow performance - consider a smaller model")
                
        else:
            print(f"❌ Model test failed: {response.status_code}")
            
    except Exception as e:
        print(f"❌ Model test error: {e}")

def main():
    print("🔍 Ollama Performance Test")
    print("=" * 30)
    
    # Test API connection
    models = test_ollama_api()
    
    if models is None:
        print("\n💡 Make sure Ollama is running:")
        print("   ollama serve")
        return
    
    if not models:
        print("\n💡 Install a model first:")
        print("   ollama pull mistral")
        return
    
    # Test each available model
    for model in models:
        model_name = model["name"]
        test_model_performance(model_name)
        print("-" * 30)

if __name__ == "__main__":
    main()
