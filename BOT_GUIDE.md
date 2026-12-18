# 🤖 NewSwindon AI Self-Healing System

Este proyecto ahora cuenta con un sistema de autodiagnóstico potenciado por Inteligencia Artificial.

## 🛠️ Herramientas Disponibles

### 1. AI Fixer (Recomendado)
Utiliza un modelo de lenguaje para entender el contexto de tu código y aplicar correcciones inteligentes.
- **Uso:** `python3 scripts/ai-fixer.py`
- **Capacidades:** Analiza lógica compleja, sugiere refactorizaciones y asegura que se cumplan las reglas de negocio del instituto.

### 2. Rule-Based Fixer
Un script rápido basado en reglas fijas (Regex) para correcciones inmediatas de sintaxis y permisos.
- **Uso:** `python3 scripts/manus-fixer.py`

## 📋 Reglas que el Bot conoce:
- **Acceso Total:** Los administradores deben ver todos los testimonios y fotos, no solo los activos.
- **Roles Flexibles:** El rol `admin` debe poder gestionar contenidos que antes eran solo para `super_admin`.
- **Chatbot Resiliente:** Si la IA falla o no hay llave, el chatbot debe buscar respuestas en las FAQs locales.
- **Performance:** Evitar cascadas de peticiones en el panel de ajustes.

## ⚠️ Requisitos
Para el `ai-fixer.py`, asegúrate de tener configurada la variable de entorno `OPENAI_API_KEY`.
