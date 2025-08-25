#!/usr/bin/env python3
"""
Setup script for Local AI Assistant
Helps verify Ollama installation and download models
"""

import subprocess
import sys
import os

def check_ollama():
    """Check if Ollama is installed and running"""
    try:
        result = subprocess.run(["ollama", "--version"], capture_output=True, text=True)
        if result.returncode == 0:
            print("✅ Ollama is installed:", result.stdout.strip())
            return True
        else:
            print("❌ Ollama not found")
            return False
    except FileNotFoundError:
        print("❌ Ollama not installed")
        return False

def check_ollama_service():
    """Check if Ollama service is running"""
    try:
        import requests
        response = requests.get("http://localhost:11434/api/tags", timeout=5)
        if response.status_code == 200:
            print("✅ Ollama service is running")
            models = response.json().get("models", [])
            if models:
                print("📦 Available models:")
                for model in models:
                    print(f"  - {model['name']}")
            else:
                print("⚠️  No models installed yet")
            return True
        else:
            print("❌ Ollama service not responding")
            return False
    except Exception as e:
        print(f"❌ Cannot connect to Ollama service: {e}")
        return False

def install_model(model_name):
    """Install a model via Ollama"""
    print(f"📥 Installing {model_name}...")
    try:
        result = subprocess.run(
            ["ollama", "pull", model_name], 
            capture_output=True, 
            text=True
        )
        if result.returncode == 0:
            print(f"✅ {model_name} installed successfully")
            return True
        else:
            print(f"❌ Failed to install {model_name}: {result.stderr}")
            return False
    except Exception as e:
        print(f"❌ Error installing {model_name}: {e}")
        return False

def main():
    print("🚀 Local AI Assistant Setup")
    print("=" * 40)
    
    # Check Ollama installation
    if not check_ollama():
        print("\n📋 Please install Ollama first:")
        print("   Visit: https://ollama.ai")
        sys.exit(1)
    
    # Start Ollama service if not running
    if not check_ollama_service():
        print("\n🔄 Starting Ollama service...")
        print("Run this command in a separate terminal:")
        print("   ollama serve")
        print("\nThen run this setup script again.")
        sys.exit(1)
    
    # Recommend models for GTX 1080
    print("\n🎯 Recommended models for GTX 1080 (8GB VRAM):")
    recommended_models = [
        ("mistral", "General purpose, great for conversations"),
        ("codellama:7b", "Code generation and programming help"),
        ("deepseek-coder:6.7b", "Advanced coding assistant")
    ]
    
    for model, description in recommended_models:
        print(f"  - {model}: {description}")
    
    # Ask user which models to install
    print("\n📥 Which model would you like to install first?")
    print("1. mistral (recommended for beginners)")
    print("2. codellama:7b (for coding)")
    print("3. deepseek-coder:6.7b (advanced coding)")
    print("4. Skip for now")
    
    choice = input("\nEnter choice (1-4): ").strip()
    
    model_map = {
        "1": "mistral",
        "2": "codellama:7b", 
        "3": "deepseek-coder:6.7b"
    }
    
    if choice in model_map:
        install_model(model_map[choice])
    
    print("\n✅ Setup complete!")
    print("\n🚀 To start the AI Assistant:")
    print("   streamlit run app.py")
    print("\n💡 Make sure Ollama service is running:")
    print("   ollama serve")

if __name__ == "__main__":
    main()
