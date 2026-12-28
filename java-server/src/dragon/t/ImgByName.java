package dragon.t;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.HashMap;

public class ImgByName {
    public String nameImg;
    public int nFrame;
    public File file;

    public ImgByName(String nameImg, int nFrame, File file) {
        this.nameImg = nameImg;
        this.nFrame = nFrame;
        this.file = file;
    }

    public byte[] getData() throws IOException {
        return Files.readAllBytes(file.toPath());
    }

    public static HashMap<Byte, HashMap<String, ImgByName>> imgByNames = new HashMap<>();

    public static void initImgByName() {
        System.out.println("Load ImgByName (lazy)");
        imgByNames.clear();

        for (byte x = 1; x <= 4; x++) {
            HashMap<String, ImgByName> map = new HashMap<>();
            imgByNames.put(x, map);

            File dir = new File(String.format("res/x%d/ImgByName", x));
            File[] files = dir.listFiles();

            if (files == null) {
                continue;
            }

            for (File file : files) {
                String fileName = file.getName();

                if (!file.isFile() || !fileName.endsWith(".png")) {
                    continue;
                }

                int num = fileName.lastIndexOf("_");
                if (num < 1) {
                    continue;
                }

                try {
                    String name = fileName.substring(0, num);
                    int nFrame = Integer.parseInt(
                        fileName.substring(num + 1, fileName.length() - 4)
                    );

                    map.put(name, new ImgByName(name, nFrame, file));
                } catch (NumberFormatException e) {
                    System.err.println("Invalid ImgByName: " + fileName);
                }
            }
        }
    }
}
