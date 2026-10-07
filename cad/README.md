# CAD parts (text-to-cad / cadgen)

Original engine-bay parts modeled with [cadgen](https://pypi.org/project/cadgen/) / build123d.
Units are millimetres. Run with the box wrappers:

```bash
export PATH="/workspace/bin:$PATH"
cd cad/src
cadgen-python c101_connector.py
cadgen-python ckp_sensor.py
cadgen-python battery.py
cadgen-python fuse_box.py
cadgen-python v6_engine_top.py
cadgen-python pentastar_top.py   # Chrysler 300 3.6 V6 top + strut tower + radiator support
```

GLBs land in `cad/GLB/` and are copied to `app/public/assets/parts/` for the stage.
