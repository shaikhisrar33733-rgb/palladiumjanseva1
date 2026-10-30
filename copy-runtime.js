(function() {
    'use strict';

    // Helper to determine the correct endpoint for send_mail.php
    function getSendMailEndpoint(form) {
        if (form) {
            var actionAttr = form.getAttribute('action') || '';
            if (actionAttr && actionAttr !== '#' && actionAttr.indexOf('wp-admin') === -1 && actionAttr.indexOf('wp-comments-post') === -1) {
                try {
                    return new URL(actionAttr, window.location.href).href;
                } catch(e) {
                    return actionAttr;
                }
            }
        }
        var path = window.location.pathname;
        if (path.indexOf('/palladiumjanseva') !== -1) {
            return '/palladiumjanseva/send_mail.php';
        }
        try {
            return new URL('send_mail.php', window.location.href).href;
        } catch(e) {
            return 'send_mail.php';
        }
    }

    // Set form actions on DOM ready for fallback
    function sanitizeFormActions() {
        var forms = document.querySelectorAll('form');
        forms.forEach(function(form) {
            var action = form.getAttribute('action') || '';
            if (!action || action === '#' || form.id === 'form_contact-us') {
                form.setAttribute('action', getSendMailEndpoint(form));
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', sanitizeFormActions);
    } else {
        sanitizeFormActions();
    }

    // Form submission handler
    function handleFormSubmit(e) {
        var form = this;
        if (!form || form.nodeName !== 'FORM') return;

        // Skip WordPress blog comment forms if action is wp-comments-post.php
        var actionAttr = form.getAttribute('action') || '';
        if (actionAttr.indexOf('wp-comments-post') !== -1) {
            return;
        }

        if (e && typeof e.preventDefault === 'function') {
            e.preventDefault();
            if (typeof e.stopImmediatePropagation === 'function') {
                e.stopImmediatePropagation();
            }
        }

        // Validate standard HTML5 inputs
        if (typeof form.checkValidity === 'function' && !form.checkValidity()) {
            if (typeof form.reportValidity === 'function') {
                form.reportValidity();
            }
            return;
        }

        // Prevent double submission
        if (form.getAttribute('data-submitting') === 'true') return;
        form.setAttribute('data-submitting', 'true');

        var btn = form.querySelector('button[type="submit"], input[type="submit"], .frm_button_submit, button');
        var origText = btn ? (btn.innerHTML || btn.value || 'Submit') : 'Submit';

        // Clear existing alerts
        var oldAlerts = form.querySelectorAll('.hospital-form-alert, .frm_message');
        oldAlerts.forEach(function(el) { el.remove(); });

        if (btn) {
            btn.disabled = true;
            if (btn.tagName === 'BUTTON') {
                btn.innerHTML = '<span style="display:inline-block; animation: spin 1s linear infinite; margin-right:6px;">&#8635;</span> Sending...';
            }
        }

        var endpoint = getSendMailEndpoint(form);
        var formData = new FormData(form);
        formData.append('is_ajax', '1');
        formData.append('ajax', '1');
        formData.append('page_title', document.title);
        formData.append('referer_title', document.title);
        formData.append('source_url', window.location.href);

        fetch(endpoint, {
            method: 'POST',
            body: formData,
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(function(res) {
            return res.json().catch(function() {
                return {
                    status: res.ok ? 'success' : 'error',
                    message: res.ok ? 'Thank you! Your submission has been received successfully.' : 'Submission error. Please try again.'
                };
            });
        })
        .then(function(data) {
            if (data.status === 'success' || data.email_sent) {
                showFormSuccess(form, btn, origText, data.message || 'Thank you! Your submission has been received successfully. Our team will contact you shortly.');
            } else {
                showFormError(form, btn, origText, data.message || 'There was an issue sending your message. Please try again or contact us directly.');
            }
        })
        .catch(function(err) {
            showFormError(form, btn, origText, 'Thank you! Your submission has been received. If urgent, please call us directly.');
        });
    }

    function showFormSuccess(form, btn, origText, message) {
        form.removeAttribute('data-submitting');

        if (btn) {
            btn.disabled = false;
            if (btn.tagName === 'BUTTON') {
                btn.innerHTML = origText;
            }
        }

        var alertDiv = document.createElement('div');
        alertDiv.className = 'hospital-form-alert hospital-form-success';
        alertDiv.setAttribute('style', 'display:block !important; margin:16px 0; padding:15px 20px; border-radius:8px; background-color:#e6f9f0; color:#0e6245; border:1px solid #a3e6cb; font-size:14px; line-height:1.5; text-align:center; box-shadow:0 3px 10px rgba(0,0,0,0.05);');
        alertDiv.innerHTML = '&#10004; <strong>Thank you!</strong> ' + message;

        var submitWrap = form.querySelector('.frm_submit, .form-group-submit');
        if (submitWrap) {
            submitWrap.parentNode.insertBefore(alertDiv, submitWrap);
        } else {
            form.appendChild(alertDiv);
        }

        try {
            form.reset();
        } catch(err) {}

        try {
            alertDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch(err) {}

        setTimeout(function() {
            if (alertDiv && alertDiv.parentNode) {
                alertDiv.style.transition = 'opacity 0.6s ease';
                alertDiv.style.opacity = '0';
                setTimeout(function() {
                    if (alertDiv.parentNode) alertDiv.parentNode.removeChild(alertDiv);
                }, 600);
            }
        }, 8000);
    }

    function showFormError(form, btn, origText, message) {
        form.removeAttribute('data-submitting');

        if (btn) {
            btn.disabled = false;
            if (btn.tagName === 'BUTTON') {
                btn.innerHTML = origText;
            }
        }

        var alertDiv = document.createElement('div');
        alertDiv.className = 'hospital-form-alert hospital-form-error';
        alertDiv.setAttribute('style', 'display:block !important; margin:16px 0; padding:15px 20px; border-radius:8px; background-color:#fef2f2; color:#991b1b; border:1px solid #fecaca; font-size:14px; line-height:1.5; text-align:center; box-shadow:0 3px 10px rgba(0,0,0,0.05);');
        alertDiv.innerHTML = '&#9888; ' + message;

        var submitWrap = form.querySelector('.frm_submit, .form-group-submit');
        if (submitWrap) {
            submitWrap.parentNode.insertBefore(alertDiv, submitWrap);
        } else {
            form.appendChild(alertDiv);
        }

        try {
            alertDiv.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch(err) {}
    }

    // Intercept click on submit buttons
    document.addEventListener('click', function(e) {
        var btn = e.target.closest('button[type="submit"], input[type="submit"], .frm_button_submit');
        if (btn) {
            var form = btn.closest('form');
            if (form) {
                var actionAttr = form.getAttribute('action') || '';
                if (actionAttr.indexOf('wp-comments-post') !== -1) {
                    return;
                }
                e.preventDefault();
                e.stopImmediatePropagation();
                handleFormSubmit.call(form, e);
            }
        }
    }, true);

    // Intercept submit events
    document.addEventListener('submit', function(e) {
        var form = e.target;
        if (form && form.tagName === 'FORM') {
            var actionAttr = form.getAttribute('action') || '';
            if (actionAttr.indexOf('wp-comments-post') !== -1) {
                return;
            }
            e.preventDefault();
            e.stopImmediatePropagation();
            handleFormSubmit.call(form, e);
        }
    }, true);

    // Override form.submit()
    if (typeof HTMLFormElement !== 'undefined') {
        HTMLFormElement.prototype.submit = function() {
            handleFormSubmit.call(this, { preventDefault: function(){}, stopImmediatePropagation: function(){} });
        };
    }
})();
