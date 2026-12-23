using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows.Forms;

// A short-lived, click-through pixel layer. Never activate or take keyboard focus.
sealed class Overlay : Form {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out Rectangle rect);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref Point p);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    readonly Bitmap strip;
    readonly IntPtr terminal;
    readonly Stopwatch clock = new Stopwatch();
    readonly Timer timer = new Timer {Interval=20};
    readonly string effect;
    readonly int cols, rows, frames, duration;
    int frame, lastPainted = -1, paints;
    bool completed;
    protected override bool ShowWithoutActivation { get { return true; } }
    protected override CreateParams CreateParams {
        get {
            var p = base.CreateParams;
            p.ExStyle |= 0x08000000 | 0x80000 | 0x80 | 0x20; // noactivate, layered, toolwindow, transparent
            return p;
        }
    }

    Overlay(IntPtr window, Bitmap image, string key) {
        terminal=window;
        strip=image;
        effect=key;
        cols=key=="error" ? 250 : 144;
        rows=key=="error" ? 140 : 72;
        frames=strip.Height/rows;
        duration=key=="commit" ? 720 : key=="error" ? 2850 : 1920;
        AutoScaleMode=AutoScaleMode.None;
        FormBorderStyle=FormBorderStyle.None;
        ShowInTaskbar=false;
        TopMost=true;
        DoubleBuffered=true;
        StartPosition=FormStartPosition.Manual;
        BackColor=TransparencyKey=Color.Magenta;
        if (!PositionLayer()) throw new InvalidOperationException();
        timer.Tick += delegate {
            int next=(int)(clock.ElapsedMilliseconds*frames/duration);
            if (next>=frames) { completed=paints>=frames/3; Close(); return; }
            if (GetForegroundWindow()!=terminal) { Close(); return; }
            if (frame==next) return;
            frame=next;
            if (!PositionLayer()) { Close(); return; }
            Invalidate();
        };
        Shown += delegate { clock.Start(); timer.Start(); };
        FormClosed += delegate { timer.Dispose(); };
    }

    bool PositionLayer() {
        Rectangle area;
        Point origin=Point.Empty;
        if (GetForegroundWindow()!=terminal || !GetClientRect(terminal,out area)
            || !ClientToScreen(terminal,ref origin) || area.Width<340 || area.Height<220) return false;
        if (effect=="error") {
            // Stay right of the prompt and above the last lines, where the hint is read.
            int dot=Math.Max(1,Math.Min(5,Math.Min(area.Width*68/100/cols,area.Height*70/100/rows)));
            var place=new Rectangle(origin.X+area.Width-cols*dot-8,origin.Y+(area.Height-rows*dot)*45/100,cols*dot,rows*dot);
            if (Opacity>.9) Opacity=.9;
            if (Bounds!=place) Bounds=place;
            return true;
        }
        int scale=Math.Min(4,Math.Min((area.Height-56)/72,Math.Max(1,(area.Width+270)/550)));
        double t=(double)frame/(frames-1);
        bool sweep=effect!="commit" && effect!="10" && effect!="14";
        double track=sweep ? 1-t : effect=="commit" ? .26 : effect=="10" ? .53 : .68;
        double alt=sweep ? .22+.36*t+.045*Math.Sin(t*2*Math.PI) : .35;
        int x=origin.X+(int)Math.Round((area.Width-144*scale)*track);
        int y=origin.Y+Math.Min(area.Height-72*scale,Math.Max(48,(int)(area.Height*alt)-36*scale));
        // Keep text legible without sampling the screen or touching terminal settings.
        double a=Math.Max(0,Math.Min(1,(track-.18)/.55));
        double opacity=effect=="commit" ? .46 : .24+.62*a*a*(3-2*a);
        if (Math.Abs(Opacity-opacity)>.003) Opacity=opacity;
        var target=new Rectangle(x,y,144*scale,72*scale);
        if (Bounds!=target) Bounds=target;
        return true;
    }
    // Enlarge one frame. From 3 pixels per dot, dim the last row and column to form a dot grid.
    static Bitmap Dots(Bitmap strip,int cols,int rows,int frame,int dot) {
        var from=new int[cols*rows];
        var data=strip.LockBits(new Rectangle(0,frame*rows,cols,rows),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
        try { for (int y=0;y<rows;y++) Marshal.Copy(IntPtr.Add(data.Scan0,y*data.Stride),from,y*cols,cols); }
        finally { strip.UnlockBits(data); }
        int width=cols*dot, height=rows*dot, key=Color.Magenta.ToArgb();
        var to=new int[width*height];
        for (int y=0;y<height;y++) for (int x=0;x<width;x++) {
            int c=from[y/dot*cols+x/dot];
            if ((c>>24)==0) c=key;
            else if (dot>2 && (x%dot==dot-1 || y%dot==dot-1))
                c=Color.FromArgb((c>>16&255)*42/100,(c>>8&255)*42/100,(c&255)*42/100).ToArgb();
            to[y*width+x]=c;
        }
        var image=new Bitmap(width,height,PixelFormat.Format32bppRgb);
        data=image.LockBits(new Rectangle(0,0,width,height),ImageLockMode.WriteOnly,PixelFormat.Format32bppRgb);
        try { Marshal.Copy(to,0,data.Scan0,to.Length); }
        finally { image.UnlockBits(data); }
        return image;
    }
    protected override void OnPaint(PaintEventArgs e) {
        e.Graphics.InterpolationMode=InterpolationMode.NearestNeighbor;
        e.Graphics.PixelOffsetMode=PixelOffsetMode.Half;
        if (effect=="error") {
            using(var image=Dots(strip,cols,rows,frame,ClientSize.Width/cols)) e.Graphics.DrawImageUnscaled(image,0,0);
        } else e.Graphics.DrawImage(strip,ClientRectangle,0,frame*72,144,72,GraphicsUnit.Pixel);
        if (lastPainted!=frame) { lastPainted=frame; paints++; }
    }
    [STAThread]
    static int Main(string[] args) {
        try {
            SetProcessDPIAware();
            if (args.Length==0) return 1;
            var window=GetForegroundWindow();
            uint id;
            GetWindowThreadProcessId(window,out id);
            using(var owner=Process.GetProcessById((int)id)) {
                if (!owner.ProcessName.Equals("WindowsTerminal",StringComparison.OrdinalIgnoreCase)) return 2;
            }
            foreach (string arg in args) {
                string key=arg;
                if (key=="push") {
                    int n=new Random().Next(1000);
                    int[] odds={220,400,550,670,770,850,910,960,990,1000};
                    int pick=n<1 ? 10 : n<21 ? 11 : n<51 ? 13 : n<81 && DateTime.Now.Hour<5 ? 12 :
                        Array.FindIndex(odds,limit=>n<limit);
                    key=pick.ToString();
                }
                int index;
                if (key!="commit" && key!="error" && (!int.TryParse(key,out index) || index<0 || index>14)) return 1;
                using(var image=new Bitmap(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"effects",key+".png")))
                using(var overlay=new Overlay(window,image,key)) {
                    Application.Run(overlay);
                    if (!overlay.completed) return 3;
                }
            }
            return 0;
        } catch (Exception) { return 1; }
    }
}
