package com.pinproof.bench;
import android.app.*;
import android.os.Bundle;
import android.webkit.*;
import android.view.*;
import android.content.Intent;
import android.net.Uri;
import android.print.PrintManager;
import java.io.*;
import android.widget.Toast;
public class MainActivity extends Activity {
 WebView web; ValueCallback<Uri[]> picker; PermissionRequest request; byte[] data;
 public void onCreate(Bundle b){
  super.onCreate(b);
  web=new WebView(this);
  setContentView(web);
  web.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setBlockNetworkLoads(true);
  web.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}});
  web.setWebChromeClient(new WebChromeClient(){
    public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
      if(picker!=null)picker.onReceiveValue(null);
      picker=cb;startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"),5);return true;
    }
    public void onPermissionRequest(PermissionRequest r){
      if(!"pinproof.invalid".equals(r.getOrigin().getHost())){r.deny();return;}
      if(checkSelfPermission("android.permission.CAMERA")==0)r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
      else {request=r; requestPermissions(new String[]{"android.permission.CAMERA"},6);}
    }
    public void onPermissionRequestCanceled(PermissionRequest r){if(request==r)request=null;}
  });
  web.addJavascriptInterface(new Bridge(),"PinProofDevice");
  try(InputStream in=getAssets().open("index.html")){
   ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[4096];int n;
   while((n=in.read(buf))!=-1)out.write(buf,0,n);
   String page=out.toString("UTF-8").replace("function download(name,url){","function download(name,url){PinProofDevice.save(name,url);return;").replace("window.print()","PinProofDevice.printLog()").replace("async function full(){","async function full(){PinProofDevice.wide();return;");
   web.loadDataWithBaseURL("https://pinproof.invalid/",page,"text/html","utf-8",null);
  }catch(Exception e){toast("Unable to open the inspection screen.");}
 }
 public void onRequestPermissionsResult(int n,String[] p,int[] g){
  if(n==6&&request!=null){if(g.length>0&&g[0]==0)request.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else request.deny();request=null;}
 }
 void toast(String msg){Toast.makeText(this,msg,Toast.LENGTH_LONG).show();}
 public void onActivityResult(int code,int result,Intent i){
  super.onActivityResult(code,result,i);Uri u=result==RESULT_OK&&i!=null?i.getData():null;
  if(code==5&&picker!=null){picker.onReceiveValue(u==null?null:new Uri[]{u});picker=null;}
  if(code==7&&u!=null&&data!=null){try(OutputStream out=getContentResolver().openOutputStream(u)){out.write(data);toast("Saved");}catch(Exception e){toast("Save failed");}data=null;}
 }
 public class Bridge {
  @JavascriptInterface public void printLog(){runOnUiThread(()->((PrintManager)getSystemService(PRINT_SERVICE)).print("PinProof",web.createPrintDocumentAdapter("PinProof"),null));}
  @JavascriptInterface public void wide(){runOnUiThread(()->web.setSystemUiVisibility(web.getSystemUiVisibility()==0?5894:0));}
  @JavascriptInterface public void save(String name,String url){runOnUiThread(()->{
   try{boolean png=url.startsWith("data:image/png;base64,");String body=url.substring(url.indexOf(',')+1);
    data=png?android.util.Base64.decode(body,0):Uri.decode(body).getBytes("UTF-8");
    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(png?"image/png":"text/csv").putExtra(Intent.EXTRA_TITLE,name),7);
   }catch(Exception ex){toast("Unable to export");}
  });}
 }
 public void onPause(){web.onPause();super.onPause();}
 public void onResume(){super.onResume();web.onResume();}
 public void onDestroy(){web.destroy();super.onDestroy();}
}
