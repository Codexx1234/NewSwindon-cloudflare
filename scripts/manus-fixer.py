import os
import re
import sys


class ProjectFixer:
    def __init__(self, root_dir):
        self.root_dir = root_dir
        self.stats = {"scanned": 0, "fixed": 0}

    def log(self, message):
        print(f"[FIXER] {message}")

    def fix_trpc_list_all(self, content):
        """Asegura que listAll pase false para obtener registros inactivos también."""
        pattern = (
            r"(listAll: adminProcedure\.query\(async \(\) => \{\s+"
            r"return await db\.(getAllTestimonials|getAllGalleryImages)\()"
        )
        new_content, count = re.subn(pattern, r"\1false", content)
        return new_content, count

    def fix_chatbot_fallback(self, content):
        """Detecta un chatbot sin fallback, pero no reescribe lógica compleja automáticamente."""
        if "chatbot:" in content and "findFaqMatch" not in content:
            self.log(
                "Detectado chatbot sin lógica de fallback manual; requiere revisión humana."
            )
        return content, 0

    def fix_settings_mutations(self, content):
        """Detecta guardados potencialmente ineficientes sin modificar código automáticamente."""
        if "handleSaveSiteInfo = () => {" in content and "Promise.all" not in content:
            self.log(
                "Detectado handleSaveSiteInfo potencialmente ineficiente; requiere revisión humana."
            )
        return content, 0

    def run(self):
        self.log(f"Iniciando escaneo en: {self.root_dir}")
        for root, _, files in os.walk(self.root_dir):
            for file in files:
                if file.endswith((".ts", ".tsx")):
                    path = os.path.join(root, file)
                    self.stats["scanned"] += 1

                    with open(path, "r", encoding="utf-8") as file_handle:
                        content = file_handle.read()

                    original_content = content
                    content, count = self.fix_trpc_list_all(content)
                    self.fix_chatbot_fallback(content)
                    self.fix_settings_mutations(content)

                    if content != original_content:
                        with open(path, "w", encoding="utf-8") as file_handle:
                            file_handle.write(content)
                        self.log(f"Corregido: {path} ({count} cambios)")
                        self.stats["fixed"] += 1

        self.log(
            "Escaneo finalizado. "
            f"Archivos analizados: {self.stats['scanned']}, "
            f"Corregidos: {self.stats['fixed']}"
        )


if __name__ == "__main__":
    project_path = sys.argv[1] if len(sys.argv) > 1 else "/home/ubuntu/project"
    fixer = ProjectFixer(project_path)
    fixer.run()
