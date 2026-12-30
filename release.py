"""Package only the reviewed source manifest, independent of local project data."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

with ZipFile('dist/source.zip', 'w') as archive:
    for name in Path('release-files.txt').read_text().splitlines():
        path = Path(name)
        if path.resolve() != Path.cwd() / path or path.is_absolute() or '..' in path.parts:
            raise ValueError(name)
        info = ZipInfo('Toki/' + name)
        info.external_attr = (0o100755 if name == 'cli.js' else 0o100644) << 16
        archive.writestr(info, path.read_bytes(), compress_type=ZIP_DEFLATED)
