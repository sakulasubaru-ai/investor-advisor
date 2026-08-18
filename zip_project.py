import zipfile
import os

files_to_zip = ['index.html', 'index.css', 'app.js', 'chatbot.js', 'market_data.js']
output_zip = r"C:\Users\t024\.gemini\antigravity\scratch\investor_advisor.zip"

print("Zipping files...")
try:
    with zipfile.ZipFile(output_zip, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for file in files_to_zip:
            file_path = os.path.join(r"C:\Users\t024\.gemini\antigravity\scratch\investor_advisor", file)
            if os.path.exists(file_path):
                zipf.write(file_path, file)
                print(f"Added {file}")
            else:
                print(f"Error: {file} not found at {file_path}")
    print(f"[OK] Zip file successfully created at: {output_zip}")
except Exception as e:
    print(f"Failed to create zip: {e}")
