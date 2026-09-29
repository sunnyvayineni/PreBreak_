package com.shopsphere;

import com.shopsphere.model.Order;
import com.shopsphere.model.OrderItem;
import com.shopsphere.model.Payment;
import com.shopsphere.repository.OrderRepository;
import com.shopsphere.service.InventoryService;
import com.shopsphere.service.NotificationService;
import com.shopsphere.service.OrderService;
import com.shopsphere.service.PaymentService;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class OrderServiceTest {

    @Test
    public void testOrderCreation() {
        Order order = new Order(1L, 250.0, "CONFIRMED");
        assertNotNull(order);
        assertEquals(250.0, order.getTotalAmount());
    }
}
