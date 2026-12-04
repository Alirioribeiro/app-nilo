"""Install the Nilo project's external Codex skills from their upstream revisions."""

from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile
import shutil

SOURCES = (
    ("microsoft/playwright-cli", "bca79d3697a7", "skills/playwright-cli"),
    ("obra/superpowers", "22f0b463e7a5", "skills/systematic-debugging"),
    ("vercel-labs/agent-skills", "5a37a6329fba", "skills/react-best-practices", "vercel-react-best-practices"),
    ("openai/skills", "49f948faa925", "skills/.curated/gh-fix-ci"),
    ("firebase/agent-skills", "2651897b88c2", "skills/firebase-auth-basics"),
    ("supabase/agent-skills", "c9be0e931b79", "skills/supabase-postgres-best-practices"),
    ("render-oss/skills", "8f74e7804c45", "skills/render-debug"),
    ("greensock/gsap-skills", "aed9cfd32777", "skills/gsap-react"),
    ("getsentry/skills", "a582c51ee29d", "skills/code-review"),
    ("google-labs-code/stitch-skills", "74b8bcf98757", "plugins/stitch-build/skills/react-vite-dashboard"),
)


def install(source, destination):
    repo, revision, folder, *aliases = source
    name = aliases[0] if aliases else Path(folder).name
    target = destination / name
    if (target / "SKILL.md").is_file():
        return f"{name}: já instalada"
    if target.exists() or target.is_symlink():
        raise RuntimeError(f"Examine a instalação existente em {target}.")

    url = f"https://codeload.github.com/{repo}/zip/{revision}"
    with urlopen(url, timeout=45) as response:
        archive_data = response.read()
    with TemporaryDirectory(dir=destination) as temporary, ZipFile(BytesIO(archive_data)) as archive:
        stage = Path(temporary) / name
        prefix = folder + "/"
        for member in archive.infolist():
            _, _, path = member.filename.partition("/")
            if path.startswith(prefix) and not member.is_dir():
                relative = Path(path[len(prefix):])
                if relative.is_absolute() or ".." in relative.parts or member.external_attr >> 28 == 10:
                    raise ValueError(f"Caminho inválido em {repo}: {path}")
                output = stage / relative
                output.parent.mkdir(parents=True, exist_ok=True)
                with archive.open(member) as source_file, output.open("wb") as target_file:
                    shutil.copyfileobj(source_file, target_file)

        if not (stage / "SKILL.md").is_file():
            raise RuntimeError(f"SKILL.md não encontrado em {repo}@{revision}.")
        stage.rename(target)
    return f"{name}: instalada de {repo}@{revision}"


def main():
    destination = Path(__file__).resolve().parents[1] / ".agents" / "skills"
    destination.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=5) as pool:
        for result in pool.map(lambda source: install(source, destination), SOURCES):
            print(result)


if __name__ == "__main__":
    main()
