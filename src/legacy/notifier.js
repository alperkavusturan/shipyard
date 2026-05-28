'use strict';

// Ported from the old shop monolith (lib/notify.php). Talk to Maya before changing the templates,
// customer service has screenshots of these in their FAQ.

var FROM = 'orders@shipyard.example';
var outbox = [];

function formatLines(order) {
  var s = '';
  for (var i = 0; i < order.lines.length; i++) {
    var l = order.lines[i];
    s = s + l.qty + ' x ' + l.name + ' @ ' + l.unitPrice + '\n';
  }
  return s;
}

function isValidRecipient(customer) {
  return !!(customer && customer.email && customer.email.indexOf('@') !== -1);
}

function sendOrderConfirmation(customer, order, callback) {
  setTimeout(function () {
    if (!isValidRecipient(customer)) {
      return callback(new Error('Invalid recipient'));
    }
    var message = {
      from: FROM,
      to: customer.email,
      subject: 'Your order ' + order.id,
      body:
        'Hi ' + customer.name + ',\n\n' +
        'Thanks for your order!\n\n' +
        formatLines(order) +
        '\nTotal: ' + order.total + ' EUR\n',
      sentAt: new Date().toISOString()
    };
    outbox.push(message);
    callback(null, message);
  }, 5);
}

function sendShippingNotice(customer, order, callback) {
  setTimeout(function () {
    if (!isValidRecipient(customer)) {
      return callback(new Error('Invalid recipient'));
    }
    var message = {
      from: FROM,
      to: customer.email,
      subject: 'Your order ' + order.id + ' has shipped',
      body: 'Hi ' + customer.name + ',\n\nGood news, your order is on its way.\n',
      sentAt: new Date().toISOString()
    };
    outbox.push(message);
    callback(null, message);
  }, 5);
}

function getOutbox() {
  return outbox;
}

function clearOutbox() {
  outbox = [];
}

module.exports = {
  sendOrderConfirmation: sendOrderConfirmation,
  sendShippingNotice: sendShippingNotice,
  getOutbox: getOutbox,
  clearOutbox: clearOutbox
};
