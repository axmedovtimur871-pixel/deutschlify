# Deutsch Kompass — frontend sources

`public/index.html` is generated from the files in this folder. Edit the sources here, not the generated file.

## Rebuild

```bash
python3 frontend/build/build.py /tmp/dk-build.html
```

## Verify the committed output is reproducible

```bash
python3 frontend/build/build.py /tmp/dk-build.html && cmp /tmp/dk-build.html public/index.html && echo OK
```

`frontend/t/index.html` is the base shell that `build.py` reads (lines 298–2080 are used). Do not reformat it.
Only the files referenced by `build.py` are kept here; backup and draft files are not part of the repo.
