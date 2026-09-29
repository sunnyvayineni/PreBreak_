import pytest
from parsers.java_parser import JavaParser
from parsers.js_ts_parser import JsTsParser
from parsers.python_parser import PythonParser
from models.schemas import LayerType, NodeType

def test_java_parser_spring_service():
    parser = JavaParser()
    java_code = """
    package com.shopsphere.service;

    import org.springframework.stereotype.Service;
    import org.springframework.beans.factory.annotation.Autowired;
    import com.shopsphere.repository.OrderRepository;
    import com.shopsphere.model.Order;

    @Service
    public class OrderService {

        @Autowired
        private OrderRepository orderRepository;

        public Order createOrder(Long userId, Double amount) {
            Order order = new Order(userId, amount);
            return orderRepository.save(order);
        }
    }
    """
    nodes, edges = parser.parse_file("src/main/java/com/shopsphere/service/OrderService.java", java_code, "")
    
    assert len(nodes) >= 2
    class_node = next(n for n in nodes if n.node_type == NodeType.CLASS)
    assert class_node.label == "OrderService"
    assert class_node.layer == LayerType.SERVICE

    # Check dependency edge on OrderRepository
    dep_edge = next((e for e in edges if "OrderRepository" in e.target), None)
    assert dep_edge is not None

def test_js_ts_parser_react_component():
    parser = JsTsParser()
    ts_code = """
    import React, { useState } from 'react';
    import axios from 'axios';

    export const CheckoutButton = () => {
        const [loading, setLoading] = useState(false);

        const handleCheckout = async () => {
            setLoading(true);
            await axios.post('/api/v1/orders/checkout', { items: [] });
            setLoading(false);
        };

        return <button onClick={handleCheckout}>Checkout</button>;
    };
    """
    nodes, edges = parser.parse_file("src/components/CheckoutButton.tsx", ts_code, "")
    assert len(nodes) >= 1
    comp_node = next(n for n in nodes if n.node_type == NodeType.FRONTEND_COMPONENT)
    assert comp_node.label == "<CheckoutButton />"
    assert comp_node.layer == LayerType.FRONTEND

    # Check API call edge
    api_edge = next((e for e in edges if "/api/v1/orders/checkout" in e.target), None)
    assert api_edge is not None
