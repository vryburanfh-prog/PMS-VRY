'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function extractFunction(name) {
  const start = html.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' must exist');
  const open = html.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < html.length; i++) {
    if (html[i] === '{') depth++;
    if (html[i] === '}') {
      depth--;
      if (depth === 0) return html.slice(start, i + 1);
    }
  }
  throw new Error(name + ' has an unterminated body');
}

test('admin mutation UI normalizes versioned API failures into visible messages', () => {
  const helper = extractFunction('getPmsApiFailureMessage_');
  const context = {};
  vm.createContext(context);
  vm.runInContext(helper, context);

  assert.equal(context.getPmsApiFailureMessage_({ success: true }, 'fallback'), '');
  assert.equal(context.getPmsApiFailureMessage_({
    success: false, message: 'Credential already exists'
  }, 'fallback'), 'Credential already exists');
  assert.equal(context.getPmsApiFailureMessage_({
    success: false, error: 'Deletion is blocked by a governed record'
  }, 'fallback'), 'Deletion is blocked by a governed record');
  assert.equal(context.getPmsApiFailureMessage_({ success: false }, 'fallback'), 'fallback');
});

test('user create, edit, status, delete and password reset handlers inspect API failures', () => {
  for (const name of [
    'handleAddUserSubmit',
    'handleEditUserSubmit',
    'handleToggleUserStatus',
    'deleteUserAccount_',
    'resetPasswordForUser_'
  ]) {
    const body = extractFunction(name);
    assert.match(body, /getPmsApiFailureMessage_\(res,/,
      name + ' must surface the server-side failure instead of treating RPC delivery as success');
  }

  const edit = extractFunction('handleEditUserSubmit');
  assert.match(edit, /verifySavedUser/);
  assert.match(edit, /reloadAdminUsersList_\(/);
  assert.match(edit, /userRecordMatchesEditPayload_\(current, payload\)/);
  assert.match(edit, /User changes saved and verified from the Users sheet/);
  assert.doesNotMatch(edit, /withSuccessHandler\(\(\)\s*=>/,
    'edit must not close the modal on an unexamined response');

  const deletion = extractFunction('deleteUserAccount_');
  assert.match(deletion, /res\.deletedUserId/);
  assert.match(deletion, /Unable to delete user:/);

  const status = extractFunction('handleToggleUserStatus');
  assert.match(status, /Error updating user status:/);
});

test('Reset Password is rendered only for an explicitly verified password-login flag', () => {
  assert.match(html, /u\.Has_Password_Login === true && role\.toLowerCase\(\) !== 'administrator'/);
});

test('user-list refresh and edit-modal loading surface API errors instead of reporting missing users', () => {
  const reload = extractFunction('reloadAdminUsersList_');
  assert.match(reload, /getPmsApiFailureMessage_\(res,/);
  assert.match(reload, /onLoaded\(null, error\)/);
  const open = extractFunction('openEditUserModal_');
  assert.match(open, /getPmsApiFailureMessage_\(res,/);
  assert.match(open, /Unable to load user:/);
});


test('admin user status badges always display explicit Active or Inactive text', () => {
  const render = extractFunction('renderAdminUsersTable');
  assert.match(render, /<span class="px-2 py-0\.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">Active<\/span>/);
  assert.match(render, /<span class="px-2 py-0\.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-600">Inactive<\/span>/);
  assert.match(render, /const isActive = u\.Is_Active === true \|\| \['TRUE', 'YES', '1'\]/);
});
