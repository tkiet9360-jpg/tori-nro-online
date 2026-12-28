package dragon.server;



import dragon.t.BgItem;

import dragon.t.GameData;

import dragon.t.GameInfo;

import dragon.t.ImageSource;

import dragon.t.ImgByName;

import dragon.t.LuckyRoundNew;

import dragon.t.LuyenTap;

import dragon.t.Map;

import dragon.t.MapTemplate;

import dragon.t.NamekBall;

import dragon.t.SmallImage;

import dragon.t.SuperRank;

import dragon.t.Util;

import hethong.ServerActivity;

import io.Message;

import java.io.File;

import java.io.FileInputStream;

import java.io.FileOutputStream;

import java.io.IOException;



/**

 *

 * @author Admin

 */

public class Dragon {

    

    protected static byte vData = 27;

    protected static byte vMap = 21;

    protected static byte vSkill = 14;

    protected static byte vItem = 37;

//    

    public static boolean isEvent_Noel = false;

    public static boolean isEvent_Mabu = false;

    public static boolean isEvent_NHS = false;

    public static boolean isEvent_NgayHe = false;

    public static boolean isEvent_TrungThu = false;

    public static boolean isEvent_Halloween = false;

    public static boolean isEvent_WorldCup2022 = false;

    public static boolean isEvent_TetNguyenDan = false;

    public static boolean isEvent_Girl = false;

    public static boolean isEvent_HungVuong = false;

    public static boolean isEvent_HE2023 = false;

    public static boolean isEvent_DIET_SAU_BO_2023 = false;

    public static boolean isEvent_VIP = false;

    public static boolean isEvent_VULAN2023 = false;

    

    /**
     * Fail early with an actionable message when original game resources
     * have not been extracted into java-server/res.
     */
    private static void validateResourceDirectories() {
        String[] required = {
            "res/imageCollision",
            "res/x1/bg", "res/x1/bgItem", "res/x1/effect",
            "res/x1/ImgSources", "res/x1/mob", "res/x1/ImgByName", "res/x1/icon",
            "res/x2/bg", "res/x2/bgItem", "res/x2/effect",
            "res/x2/ImgSources", "res/x2/mob", "res/x2/ImgByName", "res/x2/icon",
            "res/x3/bg", "res/x3/bgItem", "res/x3/effect",
            "res/x3/ImgSources", "res/x3/mob", "res/x3/ImgByName", "res/x3/icon",
            "res/x4/bg", "res/x4/bgItem", "res/x4/effect",
            "res/x4/ImgSources", "res/x4/mob", "res/x4/ImgByName", "res/x4/icon"
        };
        StringBuilder missing = new StringBuilder();
        for (String path : required) {
            File directory = new File(path);
            File[] entries = directory.isDirectory() ? directory.listFiles() : null;
            if (entries == null || entries.length == 0) {
                missing.append("\n - ").append(path)
                    .append(directory.isDirectory() ? " (empty or unreadable)" : " (missing)");
            }
        }
        if (missing.length() > 0) {
            throw new IllegalStateException(
                "TORI resources are incomplete. Extract the original resource archives "
                + "into java-server/ and ensure these directories contain files:" + missing
            );
        }
    }

    public static void main(String[] args) {

        validateResourceDirectories();

        Util.gI().setDebug(false);

        System.out.println("DEBUG="+ Util.gI().debug);

        ServerActivity.gI().Activity();

        GameData.init();

        ImageSource.initImage();

        ImgByName.initImgByName();

        Server.init();

        MapTemplate.initCollisionPixel();

        Map.initMapServer();

        Server.gI().openCace23();

        SmallImage.init();

        BgItem.init();

        GameInfo.init();

        Server.gI().initEvent();

//        Server.gI().initAnTrom();

        Server.gI().initNpc();

        NamekBall.gI().initNamekBall();

        Server.gI().openPrize();

        SuperRank.init();

        LuckyRoundNew.init();

        LuyenTap.init();

        Server.gI().initBroly();

//        Server.gI().initKuku();

//        Server.gI().initMap_Dau_Dinh();

//        Server.gI().initRambo();

//        Server.gI().initBotTop();

        Server.gI().initMabu();

        int gamePort = 14445;
        String configuredPort = System.getenv("GAME_PORT");
        if (configuredPort != null && !configuredPort.trim().isEmpty()) {
            try {
                gamePort = Integer.parseInt(configuredPort.trim());
            } catch (NumberFormatException e) {
                throw new IllegalArgumentException("GAME_PORT must be a valid TCP port", e);
            }
        }
        if (gamePort < 1 || gamePort > 65535) {
            throw new IllegalArgumentException("GAME_PORT must be between 1 and 65535");
        }
        Server.start(gamePort);

    }



    public static byte[] getFile(String url) {

        FileInputStream openFileInput;

        try {

            openFileInput = new FileInputStream(url);

            byte[] data = new byte[openFileInput.available()];

            openFileInput.read(data);

            openFileInput.close();

            return data;

        } catch (IOException e) {

            System.out.println("Path "+url);

//            e.printStackTrace();

        }

        return null;

    }



    public static void saveFile(String url, byte[] ab) {

        FileOutputStream fos;

        try {

            File f = new File(url);

            if(f.exists())

                f.delete();

            f.createNewFile();

            fos = new FileOutputStream(url);

            fos.write(ab);

            fos.flush();

            fos.close();

        } catch(IOException e) {

            e.printStackTrace();

        }

    }

    

    protected static void writeByteArray(Message msg,byte[] ab) {

        try {

            msg.writer().writeInt(ab.length);

            msg.writer().write(ab);

        } catch (IOException ex) {

            ex.printStackTrace();

        }

    }

}