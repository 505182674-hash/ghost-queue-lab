using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

internal sealed class Viewer : Form
{
    const string LocalPage = "https://ghostqueue.invalid/index.html";
    const string Headers = "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\n"
        + "X-Content-Type-Options: nosniff\r\nContent-Security-Policy: default-src 'none'; "
        + "script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; "
        + "font-src data:; media-src data: blob:; connect-src data: blob:; "
        + "worker-src blob:; base-uri 'none'; form-action 'none'\r\n";

    readonly byte[] page = Bootstrap.Read("lesson");
    CoreWebView2Environment environment;
    CoreWebView2Controller controller;
    bool full, failed;
    Rectangle restoreBounds;
    FormWindowState restoreState;

    public Viewer()
    {
        Text = Bootstrap.Title + "    ·    小岚的环岛调查";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(18, 36, 49);
        AutoScaleMode = AutoScaleMode.None;
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(640, 440);
        Rectangle area = Screen.PrimaryScreen.WorkingArea;
        double scale = Math.Min(1.0, Math.Min((area.Width - 48) / 1280.0, (area.Height - 76) / 800.0));
        ClientSize = new Size((int)(1280 * scale), (int)(800 * scale));
    }

    void Fail(Exception error)
    {
        if (failed || IsDisposed || Disposing) return;
        failed = true;
        Bootstrap.Report(error);
        Close();
    }

    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        try
        {
            CoreWebView2Environment.SetLoaderDllFolderPath(Bootstrap.SdkFolder);
            environment = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Bootstrap.Cache, "WebView2"), null);
            if (IsDisposed || Disposing) return;
            var created = await environment.CreateCoreWebView2ControllerAsync(Handle);
            if (IsDisposed || Disposing) { created.Close(); return; }
            controller = created;
            var web = controller.CoreWebView2;
            web.Settings.AreDefaultContextMenusEnabled = false;
            web.Settings.IsStatusBarEnabled = false;
            web.Settings.AreHostObjectsAllowed = false;
            web.Settings.IsWebMessageEnabled = false;
            web.Settings.IsZoomControlEnabled = true;
            web.NavigationStarting += (s, a) => { if (a.Uri != LocalPage) a.Cancel = true; };
            web.NewWindowRequested += (s, a) => a.Handled = true;
            web.PermissionRequested += (s, a) => a.State = CoreWebView2PermissionState.Deny;
            web.DownloadStarting += (s, a) => a.Cancel = true;
            web.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All,
                CoreWebView2WebResourceRequestSourceKinds.All);
            web.WebResourceRequested += (s, a) =>
            {
                string url = a.Request.Uri;
                if (url == LocalPage && a.Request.Method == "GET")
                    a.Response = environment.CreateWebResourceResponse(new MemoryStream(page, false), 200, "OK", Headers);
                else if (!url.StartsWith("data:", StringComparison.OrdinalIgnoreCase) &&
                         !url.StartsWith("blob:", StringComparison.OrdinalIgnoreCase))
                    a.Response = environment.CreateWebResourceResponse(null, 403, "Offline", "");
            };
            web.NavigationCompleted += (s, a) =>
            {
                if (!a.IsSuccess && a.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
                    BeginInvoke((Action)(() => Fail(new InvalidOperationException(a.WebErrorStatus.ToString()))));
            };
            web.ContainsFullScreenElementChanged += (s, a) => SetFull(web.ContainsFullScreenElement);
            controller.AcceleratorKeyPressed += Shortcut;
            controller.Bounds = ClientRectangle;
            controller.IsVisible = true;
            web.Navigate(LocalPage);
            controller.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
        }
        catch (Exception ex) { Fail(ex); }
    }

    void Shortcut(object sender, CoreWebView2AcceleratorKeyPressedEventArgs e)
    {
        if (e.KeyEventKind != CoreWebView2KeyEventKind.KeyDown &&
            e.KeyEventKind != CoreWebView2KeyEventKind.SystemKeyDown) return;
        Keys key = (Keys)e.VirtualKey;
        if (key != Keys.F1 && key != Keys.F11 && !(key == Keys.Escape && full)) return;
        e.Handled = true;
        if (e.PhysicalKeyStatus.WasKeyDown != 0) return;
        BeginInvoke((Action)(() => HandleKey(key)));
    }

    async void HandleKey(Keys key)
    {
        if (controller == null) return;
        if (key == Keys.F1) { Bootstrap.Notices(this); return; }
        var web = controller.CoreWebView2;
        if (web.ContainsFullScreenElement)
        {
            try { await web.ExecuteScriptAsync("if(document.fullscreenElement)document.exitFullscreen()"); }
            catch (Exception) { SetFull(false); }
        }
        else SetFull(key == Keys.F11 && !full);
    }

    void SetFull(bool value)
    {
        if (full == value) return;
        full = value;
        if (full)
        {
            restoreState = WindowState;
            restoreBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            var display = Screen.FromControl(this).Bounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = display;
        }
        else
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = restoreBounds;
            WindowState = restoreState;
        }
    }

    protected override void OnResize(EventArgs e)
    {
        base.OnResize(e);
        if (controller == null) return;
        controller.IsVisible = WindowState != FormWindowState.Minimized;
        if (controller.IsVisible) controller.Bounds = ClientRectangle;
    }

    protected override void OnMove(EventArgs e)
    {
        base.OnMove(e);
        if (controller != null) controller.NotifyParentWindowPositionChanged();
    }

    protected override void OnActivated(EventArgs e)
    {
        base.OnActivated(e);
        if (controller != null) controller.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
    }

    protected override void OnFormClosed(FormClosedEventArgs e)
    {
        var old = controller;
        controller = null;
        if (old != null) old.Close();
        base.OnFormClosed(e);
    }
}


