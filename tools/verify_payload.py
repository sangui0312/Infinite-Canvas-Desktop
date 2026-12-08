"""Check release contents and prove the read-only Web source was preserved."""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FORBIDDEN_ROOT = {'API', 'data', 'assets', 'output', 'logs', 'history.json',
                  'nas_config.json', 'media_gateway.json', 'global_config.json'}

def digest(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest() if sys.version_info >= (3, 11) else hashlib.sha256(stream.read()).hexdigest()

def main():
    manifest_path = ROOT / 'docs/source-fork-manifest.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8')) if manifest_path.is_file() else None
    if manifest:
        original = Path(manifest['source'])
        changed = [item['path'] for item in manifest['files'] if not (original / item['path']).is_file() or digest(original / item['path']) != item['sha256']]
        if changed:
            raise SystemExit('Web source verification failed: ' + ', '.join(changed[:8]))
    source = ROOT / 'backend'
    payload = ROOT / 'dist/win-unpacked/resources/backend'
    if not payload.is_dir():
        raise SystemExit('Build the app first.')
    for forbidden in FORBIDDEN_ROOT:
        if (payload / forbidden).exists():
            raise SystemExit('Private/generated path found in payload: ' + forbidden)
    if (payload / 'CLI').exists():
        raise SystemExit('Optional CLI installers must not be bundled')
    files = list(payload.rglob('*'))
    for file in files:
        if file.is_file() and (file.name == '.env' or '__pycache__' in file.parts or file.suffix in {'.pyc', '.pyo', '.log'}):
            raise SystemExit('Private/cache file found in payload: ' + str(file.relative_to(payload)))
    required = ['main.py', 'VERSION', 'desktop_entry.py', 'python/python.exe',
                'tools/ffmpeg/ffmpeg.exe', 'tools/ffmpeg/ffprobe.exe', 'py-libs/pytoshop/__init__.py',
                'static/index.html', 'static/js/canvas.js', 'static/js/smart-canvas.js',
                'static/js/api-settings.js', 'static/css/api-settings.css',
                'static/js/desktop-updates.js', 'static/js/desktop-release-notes.js',
                'static/js/smart-director.js', 'static/js/smart-director-model.js',
                'static/css/smart-director.css', 'static/desktop-update-notes.json',
                'legacy_import.py', 'desktop-app-version.json',
                'static/js/desktop-storage.js', 'static/js/desktop-legacy-import.js',
                'static/js/media-cleanup.js', 'static/css/media-cleanup.css',
                'static/js/gpt-image26.js', 'static/agent-runtime/gpt_image26.py',
                'static/agent-runtime/svg_renderer/resvg_py/resvg_py.pyd', 'static/js/minimax-video.js', 'static/agent-runtime/minimax_video.py',
                'static/media-runtime/media_catalog.py', 'static/media-runtime/media_sources.py',
                'static/agent-runtime/agent_canvas_ops.py', 'static/agent-runtime/canvas_agent_host.py',
                'static/agent-runtime/canvas_agent/service.py', 'static/agent-runtime/canvas_agent/personas.py',
                'static/agent-runtime/canvas_agent/planning.py', 'static/js/smart-agent.js',
                'static/js/smart-agent-merge.js', 'static/css/smart-agent.css']
    for rel in required:
        file = payload / rel
        if not file.is_file() or digest(file) != digest(source / rel):
            raise SystemExit('Missing or stale payload resource: ' + rel)
    if (payload / 'tools/dreamina/dreamina.exe').exists():
        raise SystemExit('Optional unbundled CLI found in payload')
    result = {'web_source_unchanged': True if manifest else None,
              'web_source_files_checked': len(manifest['files']) if manifest else 0,
              'required_resources_verified': len(required), 'private_root_paths_absent': True,
              'payload_files': sum(file.is_file() for file in files)}
    (ROOT / '.test-data').mkdir(exist_ok=True)
    (ROOT / '.test-data/payload-verification.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(result))

if __name__ == '__main__':
    main()
