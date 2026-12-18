import os
import sys
import json
from openai import OpenAI

# La credencial se obtiene únicamente del entorno y nunca se versiona.
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

class AISelfHealingBot:
    def __init__(self, root_dir):
        self.root_dir = root_dir
        self.rules = [
            "Asegurar que los endpoints listAll devuelvan todos los registros (pasando false a los métodos de DB).",
            "Permitir que el rol 'admin' tenga acceso a funciones previamente restringidas a 'super_admin'.",
            "Implementar fallback de FAQ matching en el chatbot si no hay API Key.",
            "Optimizar mutaciones de frontend usando Promise.all y async/await.",
            "Asegurar que las tablas de base de datos se inicialicen si están vacías."
        ]

    def log(self, msg):
        print(f"[AI-BOT] {msg}")

    def analyze_and_fix_file(self, file_path):
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()

        prompt = f"""
        Actúa como un experto en Fullstack Senior. Analiza el siguiente archivo de código y corrígelo basándote en estas reglas de negocio:
        {json.dumps(self.rules, indent=2)}

        CÓDIGO ACTUAL:
        ---
        {content}
        ---

        INSTRUCCIONES:
        1. Identifica si el código viola alguna de las reglas.
        2. Si hay errores, devuelve ÚNICAMENTE el código completo corregido.
        3. Si no hay nada que corregir, devuelve la palabra "SKIP".
        4. No incluyas explicaciones, solo el código o "SKIP".
        """

        try:
            response = client.chat.completions.create(
                model="gpt-4.1-mini",
                messages=[{"role": "user", "content": prompt}]
            )
            
            result = response.choices[0].message.content.strip()
            
            if result != "SKIP" and len(result) > 10:
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(result)
                self.log(f"✅ Archivo corregido por IA: {file_path}")
                return True
        except Exception as e:
            self.log(f"❌ Error analizando {file_path}: {e}")
        
        return False

    def run(self):
        self.log("Iniciando escaneo inteligente del proyecto...")
        for root, _, files in os.walk(self.root_dir):
            for file in files:
                if file.endswith((".ts", ".tsx")) and "node_modules" not in root:
                    path = os.path.join(root, file)
                    # Solo analizamos archivos clave para ahorrar tokens en este ejemplo
                    if any(key in file.lower() for key in ["router", "admin", "db", "chatbot"]):
                        self.log(f"Analizando {file}...")
                        self.analyze_and_fix_file(path)
        self.log("Proceso de autocuración finalizado.")

if __name__ == "__main__":
    bot = AISelfHealingBot("/home/ubuntu/project")
    bot.run()
