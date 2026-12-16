using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Diagnostics;
using System.Text.RegularExpressions;
using System.Threading;
using System.Reflection;

class Downfield {
    static string host, page;
    static void Main(string[] args) {
        ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
        using(var reader = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("index.html")))
            page = reader.ReadToEnd();
        var server = new TcpListener(IPAddress.Loopback,0);
        server.Start();
        host = "127.0.0.1:" + ((IPEndPoint)server.LocalEndpoint).Port;
        Console.WriteLine("http://" + host + "/");
        Console.WriteLine("Downfield - keep this window open while using the app. Close to stop.");
        if(args.Length==0) Process.Start("http://" + host + "/");
        while(true) {
            var client = server.AcceptTcpClient();
            ThreadPool.QueueUserWorkItem(delegate { Serve(client); });
        }
    }
    static void Serve(TcpClient client) {
        using(client) try {
            client.ReceiveTimeout=4000;
            client.SendTimeout=10000;
            var stream=client.GetStream();
            var input=new StreamReader(stream);
            var line=input.ReadLine();
            if(line==null || !line.StartsWith("GET ")) return;
            string path=line.Split(' ')[1], h;
            bool local=false;
            while(!string.IsNullOrEmpty(h=input.ReadLine()))
                if(h=="Host: "+host) local=true;
            if(!local) return;
            string body="Not found", status="404 Not Found", mime="text/plain";
            if(path=="/") {
                body=page; status="200 OK"; mime="text/html";
            } else if(path=="/lines" || Regex.IsMatch(path,@"^/espn/(scoreboard\?dates=20[0-9]{2}&seasontype=2&week=([1-9]|1[0-8])|summary\?event=[0-9]{6,12})$")) {
                try {
                    var req=WebRequest.CreateHttp(path=="/lines" ? "https://www.bettingpros.com/nfl/props/over-under-trends/" : "https://site.api.espn.com/apis/site/v2/sports/football/nfl/"+path.Substring(6));
                    req.Timeout=18000;
                    req.ReadWriteTimeout=18000;
                    req.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
                    using(var response=req.GetResponse())
                    using(var r=new StreamReader(response.GetResponseStream())) body=r.ReadToEnd();
                    if(path=="/lines"){
                        const string marker="var ouTrendsData = ";
                        int pos=body.IndexOf(marker,StringComparison.Ordinal);
                        int end=body.IndexOf("</script>",Math.Max(0,pos),StringComparison.Ordinal);
                        if(pos<0 || end<=pos+marker.Length) throw new WebException();
                        body=body.Substring(pos+marker.Length,end-pos-marker.Length).Trim().TrimEnd(';');
                    }
                    status="200 OK"; mime="application/json";
                } catch(WebException) {status="502 Bad Gateway";body="Feed unavailable";}
            }
            var bytes=Encoding.UTF8.GetBytes(body);
            var header=Encoding.ASCII.GetBytes("HTTP/1.1 "+status+"\r\nContent-Type: "+mime+"; charset=utf-8\r\nContent-Length: "+bytes.Length+"\r\nConnection: close\r\nX-Content-Type-Options: nosniff\r\n\r\n");
            stream.Write(header,0,header.Length);
            stream.Write(bytes,0,bytes.Length);
        } catch(Exception ex) {Console.Error.WriteLine(ex.Message);}
    }
}