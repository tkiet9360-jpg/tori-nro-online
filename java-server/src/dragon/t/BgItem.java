package dragon.t;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import org.json.simple.JSONArray;
import org.json.simple.JSONValue;
import org.json.simple.parser.ParseException;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.Arrays;
import java.util.HashMap;

/**
 * Original background image metadata and image data.
 * @author TGDD
 */
public class BgItem {
    public int id;
    public short idImage;
    public byte layer;
    public short dx;
    public short dy;
    public byte[] tileX;
    public byte[] tileY;

    public BgItem(ResultSet res) throws SQLException, ParseException {
        this.id = res.getShort("id");
        this.idImage = res.getShort("idImage");
        this.layer = res.getByte("layer");
        this.dx = res.getShort("dx");
        this.dy = res.getShort("dy");
        JSONArray jarr1 = (JSONArray) JSONValue.parseWithException(res.getString("tileX"));
        JSONArray jarr2 = (JSONArray) JSONValue.parseWithException(res.getString("tileY"));
        if (jarr1.size() != jarr2.size()) {
            throw new ParseException(ParseException.ERROR_UNEXPECTED_TOKEN);
        }
        this.tileX = new byte[jarr1.size()];
        this.tileY = new byte[jarr2.size()];
        for (int i = 0; i < tileX.length; i++) {
            this.tileX[i] = Byte.parseByte(jarr1.get(i).toString());
            this.tileY[i] = Byte.parseByte(jarr2.get(i).toString());
        }
    }

    public static HashMap<Integer, byte[]> newSmallVersion = new HashMap<>();
    public static HashMap<Byte, byte[][]> images = new HashMap<>();
    public static ArrayList<BgItem> aItemBg = new ArrayList<>();

    public static void init() {
        System.out.println("Load BgItem");
        newSmallVersion.clear();
        images.clear();

        for (int x = 1; x <= 4; x++) {
            File dir = new File(String.format("res/x%d/bgItem", x));
            File[] listed = dir.listFiles();
            if (listed == null) {
                throw new IllegalStateException("Missing or unreadable background resource directory: " + dir.getPath());
            }

            int max = -1;
            for (File file : listed) {
                if (!file.isFile()) continue;
                String name = file.getName();
                int dot = name.lastIndexOf('.');
                if (dot > 0) name = name.substring(0, dot);
                try {
                    int id = Integer.parseInt(name);
                    if (id >= 0 && id < Short.MAX_VALUE && id > max) max = id;
                } catch (NumberFormatException ignored) {
                    // Ignore non-numeric resource files.
                }
            }

            byte[] smallVersion = new byte[max + 1];
            byte[][] imageData = new byte[max + 1][];
            for (File file : listed) {
                if (!file.isFile()) continue;
                String name = file.getName();
                int dot = name.lastIndexOf('.');
                if (dot > 0) name = name.substring(0, dot);
                final int id;
                try {
                    id = Integer.parseInt(name);
                } catch (NumberFormatException ignored) {
                    continue;
                }
                if (id < 0 || id > max) continue;

                try {
                    imageData[id] = Files.readAllBytes(file.toPath());
                    smallVersion[id] = (byte) (file.length() % 127);
                } catch (IOException e) {
                    throw new IllegalStateException("Cannot read background image: " + file.getPath(), e);
                }
            }

            images.put((byte) x, imageData);
            newSmallVersion.put(x, smallVersion);
        }
    }
}
