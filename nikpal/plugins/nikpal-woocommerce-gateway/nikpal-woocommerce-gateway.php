<?php
/**
 * Plugin Name: NikPal WooCommerce Gateway
 * Plugin URI: https://nikpal.ir
 * Description: Adds a configurable NikPal payment gateway to WooCommerce.
 * Version: 1.0.0
 * Author: NikPal
 * Requires at least: 6.4
 * Tested up to: 6.7
 * Requires PHP: 7.4
 * WC requires at least: 8.0
 * WC tested up to: 9.0
 * Text Domain: nikpal-woocommerce-gateway
 */

if (!defined('ABSPATH')) {
    exit;
}

add_action('plugins_loaded', 'nikpal_woocommerce_gateway_load', 11);

function nikpal_woocommerce_gateway_load() {
    if (!class_exists('WC_Payment_Gateway')) {
        return;
    }

    require_once __DIR__ . '/includes/class-wc-nikpal-gateway.php';

    add_filter('woocommerce_payment_gateways', function ($gateways) {
        $gateways[] = 'WC_Gateway_NikPal';
        return $gateways;
    });
}
