/* WorkBuddy 云服务（公开部分）：站点从云端读取后台维护的安装包与鸿蒙邀测信息。
   这里的 endpoint / publishableKey 只是应用标识，随前端公开，真正的权限由云端 RLS 控制。 */
(function () {
  var publicConfig = {
    endpoint: "https://tangyuan-daily.app.workbuddy.host",
    oauthRelayBaseUrl: "https://www.workbuddy.cn/v2/as/genie-baas/oauth",
    publishableKey: "wbpk_1b7qM3J1OuFACWFNQeb58K_bYFNAyLg1lxoSYrQAmXocsQP8oxA6w8F"
  };

  window.SITE_CLOUD = publicConfig;

  if (!window.WorkBuddyCloud || !window.WorkBuddyCloud.createWorkBuddyCloud) {
    window.SiteCloud = null;
    return;
  }

  var cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
    endpoint: publicConfig.endpoint,
    oauthRelayBaseUrl: publicConfig.oauthRelayBaseUrl,
    publishableKey: publicConfig.publishableKey
  });

  window.SiteCloud = {
    cloud: cloud,
    /* 公开读取工具列表（site_tools 表对所有访客只读） */
    fetchTools: function () {
      return cloud.database
        .from("site_tools")
        .select("*")
        .order("sort", { ascending: true })
        .then(function (res) {
          if (res.error) throw res.error;
          return res.data || [];
        });
    }
  };
})();
