package art.windstars.realm;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Base64;

/** Negative fixtures for the local A06 transfer header. No document provider. */
public final class Reject implements FrameTransfer.Owner {
    String last;
    public boolean busy(){ return false; }
    public void reply(String data){ last=data; }
    public void complete(FrameTransfer.Payload payload){ throw new AssertionError("foreign payload accepted"); }
    static final String T="63a778da-4e59-4b28-94fd-bc4ffeff2f31";
    static final String ID="00000000-0000-4000-8000-000000000002";
    static void refuse(String source, String before, String after) {
        String variant=source.replace(before,after);
        if(variant.equals(source))throw new AssertionError("test input missing");
        byte[] b=variant.getBytes(StandardCharsets.UTF_8);
        if(b.length>24576)throw new AssertionError("use the small sample");
        FrameTransfer rx=new FrameTransfer();
        Reject receiver=new Reject();
        rx.onMessage("begin:"+T+":"+b.length+":"+ID,receiver);
        if(!("next:"+T+":0").equals(receiver.last))throw new AssertionError("preflight failed");
        rx.onMessage("chunk:"+T+":0:"+Base64.getEncoder().encodeToString(b),receiver);
        if(!("failed:"+T).equals(receiver.last)||rx.ticket()!=null)throw new AssertionError("reject not observed");
    }
    public static void main(String[] args)throws Exception{
        String body=new String(Files.readAllBytes(Paths.get(args[0])),StandardCharsets.UTF_8);
        refuse(body,"D877-A06","D876-A04");
        refuse(body,"c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d","e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947");
        refuse(body,"DryBank-877-Journal-Straight","DryBank-876-P1-Terrain");
        refuse(body,"\"targetMs\":10000","\"targetMs\":1000");
        refuse(body,ID,"00000000-0000-4000-8000-000000000003");
        System.out.println("{\"ok\":true,\"foreignRecorder\":true,\"foreignSource\":true,\"foreignBuild\":true,\"wrongWindow\":true,\"wrongRecordID\":true}");
    }
}
