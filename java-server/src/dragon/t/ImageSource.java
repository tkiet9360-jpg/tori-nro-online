package dragon.t;

import dragon.server.mResources;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.HashMap;

public class ImageSource {
    public static HashMap<Byte, ArrayList<String>> imageOriginals = new HashMap<>();
    public static HashMap<String, byte[]> imgData = new HashMap<>();
    public static HashMap<Byte, Integer> hVersion = new HashMap<>();

    public static void initImage() {
        System.out.println("Load ImgSources (lazy)");
        imageOriginals.clear();
        imgData.clear();
        hVersion.clear();

        for (byte x = 1; x <= 4; x++) {
            File dir = new File(String.format("res/x%d/ImgSources", x));
            File[] files = dir.listFiles();
            ArrayList<String> originals = new ArrayList<>();
            int length = 0;

            if (files != null) {
                for (File file : files) {
                    if (!file.isFile() || !file.getName().endsWith(".png")) {
                        continue;
                    }

                    String original = file.getName()
                        .replace(" ; ", "/")
                        .replace(".png", "");

                    originals.add(original);
                    length += file.length();
                }
            }

            imageOriginals.put(x, originals);
            hVersion.put(x, length);
        }
    }

    public static byte[] getImageData(byte zoom, String original) {
        ArrayList<String> originals = imageOriginals.get(zoom);

        if (originals == null || !originals.contains(original)) {
            return null;
        }

        File file = new File(String.format(mResources.PATH_IMG, zoom, original));

        try {
            if (!file.isFile()) {
                return null;
            }
            return Files.readAllBytes(file.toPath());
        } catch (IOException e) {
            e.printStackTrace();
            return null;
        }
    }
}
