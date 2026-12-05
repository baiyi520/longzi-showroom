(function () {
  var loading = document.getElementById('loading');
  window.showroomFailure = function (error, stage) {
    loading.hidden = false;
    loading.textContent = stage === 'graphics' ? '手机图形资源不足，请使用轻量模式重新打开。' : '三维资源未能加载，请检查网络后重试。';
    var retry = document.createElement('a');
    retry.href = '?quality=mobile&v=20261205-4&retry=' + Date.now();
    retry.textContent = '重新加载轻量版';
    retry.style.cssText = 'display:block;margin:14px auto;padding:12px;background:#fff;border:1px solid #9e7e45;border-radius:5px;color:#72562d;width:max-content;pointer-events:auto';
    loading.appendChild(retry);
    var detail = document.createElement('small');
    detail.style.cssText = 'display:block;margin:12px 24px;overflow-wrap:anywhere';
    detail.textContent = '错误信息：' + String(error && error.message || error).slice(0, 180);
    loading.appendChild(detail);
  };
  import('./app.js?v=20261205-4').catch(function (error) { window.showroomFailure(error, 'startup'); });
})();
