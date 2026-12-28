import importlib.util
from pathlib import Path
import tempfile
import unittest
import zipfile

SCRIPT = Path(__file__).with_name("install_tori_resources.py")
SPEC = importlib.util.spec_from_file_location("tori_resource_installer", SCRIPT)
installer = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(installer)


class ResourceInstallerTests(unittest.TestCase):
    def test_ignores_non_resource_archive_entries(self):
        self.assertIsNone(installer.safe_member("SRC TORI/ae_game.sql"))
        self.assertIsNone(installer.safe_member("README.txt"))

    def test_strips_only_top_level_res_prefix(self):
        self.assertEqual(installer.safe_member("res/x1/bg/0.png").as_posix(), "x1/bg/0.png")

    def test_rejects_parent_traversal(self):
        with self.assertRaises(ValueError):
            installer.safe_member("res/../../outside.txt")

    def test_rejects_incomplete_archive_without_installing(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            archive = root / "small.zip"
            java_server = root / "java-server"
            with zipfile.ZipFile(archive, "w") as zf:
                zf.writestr("res/imageCollision/0.png", b"not-a-real-png")
            with self.assertRaisesRegex(ValueError, "missing required resource folders"):
                installer.install(archive, java_server)
            self.assertFalse((java_server / "res").exists())
            self.assertEqual(list(java_server.glob(".tori-res-*")), [])


if __name__ == "__main__":
    unittest.main()
