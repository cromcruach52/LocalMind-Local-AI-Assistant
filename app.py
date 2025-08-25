import streamlit as st
import sqlite3
import subprocess
import json
import os
from datetime import datetime
from typing import List, Dict, Optional

class OllamaChat:
    def __init__(self, db_path: str = "chat_history.db"):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """Initialize SQLite database for chat history"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Chat history table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS chat_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_message TEXT NOT NULL,
                ai_response TEXT NOT NULL,
                model_name TEXT NOT NULL,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Files table for Phase 2
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS uploaded_files (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                file_path TEXT NOT NULL,
                file_type TEXT NOT NULL,
                upload_timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        conn.commit()
        conn.close()
    
    def ask_ollama(self, prompt: str, model: str = "mistral", context: List[Dict] = None) -> str:
        """Send prompt to Ollama and get response"""
        try:
            # Build conversation context
            messages = []
            if context:
                for msg in context[-5:]:  # Last 5 messages for context
                    messages.extend([
                        {"role": "user", "content": msg["user_message"]},
                        {"role": "assistant", "content": msg["ai_response"]}
                    ])
            
            messages.append({"role": "user", "content": prompt})
            
            # Use ollama API (requires ollama serve to be running)
            import requests
            
            response = requests.post(
                "http://localhost:11434/api/chat",
                json={
                    "model": model,
                    "messages": messages,
                    "stream": False
                }
            )
            
            if response.status_code == 200:
                return response.json()["message"]["content"]
            else:
                # Fallback to subprocess if API not available
                return self._ask_ollama_subprocess(prompt, model)
                
        except Exception as e:
            st.error(f"Error communicating with Ollama: {e}")
            return "Sorry, I encountered an error. Please make sure Ollama is running."
    
    def _ask_ollama_subprocess(self, prompt: str, model: str) -> str:
        """Fallback method using subprocess"""
        try:
            result = subprocess.run(
                ["ollama", "run", model, prompt],
                capture_output=True,
                text=True,
                timeout=60
            )
            return result.stdout.strip()
        except subprocess.TimeoutExpired:
            return "Request timed out. Please try again."
        except Exception as e:
            return f"Error: {e}"
    
    def save_chat(self, user_message: str, ai_response: str, model: str):
        """Save chat exchange to database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            INSERT INTO chat_history (user_message, ai_response, model_name)
            VALUES (?, ?, ?)
        ''', (user_message, ai_response, model))
        
        conn.commit()
        conn.close()
    
    def get_chat_history(self, limit: int = 50) -> List[Dict]:
        """Retrieve chat history from database"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT user_message, ai_response, model_name, timestamp
            FROM chat_history
            ORDER BY timestamp DESC
            LIMIT ?
        ''', (limit,))
        
        rows = cursor.fetchall()
        conn.close()
        
        return [
            {
                "user_message": row[0],
                "ai_response": row[1],
                "model_name": row[2],
                "timestamp": row[3]
            }
            for row in reversed(rows)  # Show oldest first
        ]

def main():
    st.set_page_config(
        page_title="Local AI Assistant",
        page_icon="🤖",
        layout="wide"
    )
    
    st.title("🤖 Local AI Assistant")
    st.caption("Powered by Ollama - Running on your GTX 1080")
    
    # Initialize chat system
    if 'chat_system' not in st.session_state:
        st.session_state.chat_system = OllamaChat()
    
    # Sidebar for model selection and settings
    with st.sidebar:
        st.header("⚙️ Settings")
        
        # Model selection
        available_models = ["mistral", "codellama", "deepseek-coder", "llama2"]
        selected_model = st.selectbox(
            "Select Model",
            available_models,
            index=0,
            help="Choose the Ollama model to use"
        )
        
        st.info(f"💡 **GTX 1080 Tip**: Stick to 7B models for best performance")
        
        # Chat controls
        if st.button("🗑️ Clear Chat History"):
            # Clear session state
            if 'messages' in st.session_state:
                st.session_state.messages = []
            st.rerun()
        
        # Phase 2 placeholder
        st.header("📁 Files (Phase 2)")
        st.info("File upload coming in Phase 2!")
    
    # Initialize chat messages
    if "messages" not in st.session_state:
        st.session_state.messages = st.session_state.chat_system.get_chat_history()
    
    # Display chat messages
    for message in st.session_state.messages:
        with st.chat_message("user"):
            st.markdown(message["user_message"])
        with st.chat_message("assistant"):
            st.markdown(message["ai_response"])
            st.caption(f"Model: {message.get('model_name', 'unknown')} | {message.get('timestamp', '')}")
    
    # Chat input
    if prompt := st.chat_input("Ask me anything..."):
        # Add user message to chat
        st.session_state.messages.append({
            "user_message": prompt,
            "ai_response": "",
            "model_name": selected_model,
            "timestamp": datetime.now().isoformat()
        })
        
        # Display user message
        with st.chat_message("user"):
            st.markdown(prompt)
        
        # Get AI response
        with st.chat_message("assistant"):
            with st.spinner(f"Thinking with {selected_model}..."):
                # Get context from recent messages
                context = st.session_state.messages[-6:-1] if len(st.session_state.messages) > 1 else []
                
                response = st.session_state.chat_system.ask_ollama(
                    prompt, 
                    selected_model, 
                    context
                )
                
                st.markdown(response)
                st.caption(f"Model: {selected_model} | {datetime.now().strftime('%H:%M:%S')}")
        
        # Update the last message with AI response
        st.session_state.messages[-1]["ai_response"] = response
        
        # Save to database
        st.session_state.chat_system.save_chat(prompt, response, selected_model)

if __name__ == "__main__":
    main()
